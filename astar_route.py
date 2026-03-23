"""
============================================================
RouteAI — Intelligent Delivery Route Planner
astar_route.py  |  Python A* Backend Engine
============================================================

Requirements:
    pip install networkx matplotlib numpy

Usage:
    python astar_route.py

This module provides:
  - A* pathfinding between two nodes in a weighted graph
  - Nearest-neighbor TSP seeding for multi-stop ordering
  - Full multi-stop route optimisation
  - NetworkX graph building and Matplotlib visualisation
"""

import heapq
import math
import random
import time
from typing import Optional

# ── Optional dependencies (visualisation) ──
try:
    import networkx as nx
    import matplotlib.pyplot as plt
    import matplotlib.patches as mpatches
    VISUAL = True
except ImportError:
    VISUAL = False
    print("[INFO] Install networkx + matplotlib for graph visualisation.")


# ════════════════════════════════════════════════
# 1. HEURISTIC — Euclidean distance
# ════════════════════════════════════════════════

def euclidean(a: tuple, b: tuple) -> float:
    """Straight-line (Euclidean) distance between two (x, y) coordinates."""
    return math.hypot(a[0] - b[0], a[1] - b[1])


def haversine(coord_a: tuple, coord_b: tuple) -> float:
    """
    Great-circle distance (km) between two GPS coordinates.
    coord = (latitude_degrees, longitude_degrees)
    Used as admissible heuristic for real-world road networks.
    """
    R = 6371.0  # Earth radius in km
    lat1, lon1 = math.radians(coord_a[0]), math.radians(coord_a[1])
    lat2, lon2 = math.radians(coord_b[0]), math.radians(coord_b[1])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2)**2
    return R * 2 * math.asin(math.sqrt(a))


# ════════════════════════════════════════════════
# 2. A* SINGLE-PAIR PATHFINDING
# ════════════════════════════════════════════════

def astar(
    graph:      dict,
    start:      str,
    goal:       str,
    coords:     dict,
    heuristic=  euclidean
) -> tuple[list[str], float, list[str]]:
    """
    A* search from `start` to `goal` on a weighted graph.

    Parameters
    ----------
    graph     : adjacency dict  { node: [(neighbour, weight), ...] }
    start     : source node key
    goal      : target node key
    coords    : node positions  { node: (x, y) }
    heuristic : callable(coord_a, coord_b) -> float  (must be admissible)

    Returns
    -------
    path      : list of node keys from start to goal  (empty if unreachable)
    cost      : total path cost
    explored  : nodes expanded in order
    """
    # Priority queue entries: (f_cost, counter, node)
    counter   = 0
    open_heap = [(0.0, counter, start)]
    g_cost    = {start: 0.0}
    came_from = {}
    explored  = []

    while open_heap:
        f, _, current = heapq.heappop(open_heap)

        # Skip stale entries
        if f > g_cost.get(current, math.inf) + heuristic(coords[current], coords[goal]):
            continue

        explored.append(current)

        if current == goal:
            # Reconstruct path
            path = []
            node = current
            while node is not None:
                path.append(node)
                node = came_from.get(node)
            path.reverse()
            return path, g_cost[goal], explored

        for neighbour, weight in graph.get(current, []):
            tentative_g = g_cost[current] + weight
            if tentative_g < g_cost.get(neighbour, math.inf):
                came_from[neighbour] = current
                g_cost[neighbour]    = tentative_g
                h                    = heuristic(coords[neighbour], coords[goal])
                f_new                = tentative_g + h
                counter             += 1
                heapq.heappush(open_heap, (f_new, counter, neighbour))

    return [], math.inf, explored  # No path found


# ════════════════════════════════════════════════
# 3. NEAREST-NEIGHBOUR TSP TOUR (greedy seed)
# ════════════════════════════════════════════════

def nearest_neighbour_tour(depot: str, stops: list[str], coords: dict) -> list[str]:
    """
    Greedy nearest-neighbour heuristic for TSP ordering.
    Starts at depot, always visits the closest unvisited stop next.

    Returns ordered list starting and ending at depot.
    """
    unvisited = set(stops)
    tour      = [depot]
    current   = depot

    while unvisited:
        nearest = min(unvisited, key=lambda n: euclidean(coords[current], coords[n]))
        tour.append(nearest)
        unvisited.discard(nearest)
        current = nearest

    tour.append(depot)  # return to depot
    return tour


# ════════════════════════════════════════════════
# 4. MULTI-STOP ROUTE OPTIMISER
# ════════════════════════════════════════════════

def optimise_route(
    graph:  dict,
    depot:  str,
    stops:  list[str],
    coords: dict
) -> dict:
    """
    Full multi-stop delivery route optimisation using:
      1. Nearest-neighbour heuristic to order the stops
      2. A* to find the shortest path for each leg

    Returns
    -------
    dict with keys:
      'tour'           : ordered visit list (depot → ... → depot)
      'legs'           : per-leg A* paths
      'total_distance' : sum of all leg costs
      'nodes_explored' : total nodes expanded by A*
      'time_ms'        : wall-clock solve time in milliseconds
    """
    t0    = time.perf_counter()
    tour  = nearest_neighbour_tour(depot, stops, coords)
    legs  = []
    total = 0.0
    total_explored = 0

    print(f"\n{'═'*55}")
    print(f"  RouteAI — A* Multi-Stop Route Optimiser")
    print(f"{'═'*55}")
    print(f"  Depot  : {depot}")
    print(f"  Stops  : {', '.join(stops)}")
    print(f"  NN Tour: {' → '.join(tour)}")
    print(f"{'─'*55}")

    for i in range(len(tour) - 1):
        frm, to = tour[i], tour[i + 1]
        path, cost, explored = astar(graph, frm, to, coords)
        legs.append({'from': frm, 'to': to, 'path': path, 'cost': cost})
        total          += cost
        total_explored += len(explored)

        status = "✓" if path else "✗ NO PATH"
        print(f"  Leg {i+1:02d}: {frm:8s} → {to:8s}  "
              f"cost={cost:7.2f}  explored={len(explored):3d}  {status}")
        if path:
            print(f"          Path: {' → '.join(path)}")

    elapsed = (time.perf_counter() - t0) * 1000
    print(f"{'─'*55}")
    print(f"  Total distance : {total:.2f} units")
    print(f"  Nodes explored : {total_explored}")
    print(f"  Solve time     : {elapsed:.3f} ms")
    print(f"{'═'*55}\n")

    return {
        'tour':           tour,
        'legs':           legs,
        'total_distance': total,
        'nodes_explored': total_explored,
        'time_ms':        elapsed,
    }


# ════════════════════════════════════════════════
# 5. GRAPH BUILDER
# ════════════════════════════════════════════════

def build_graph(edges: list[tuple]) -> dict:
    """
    Build an undirected weighted adjacency dict from an edge list.

    edges : list of (node_a, node_b, weight)
    """
    graph = {}
    for a, b, w in edges:
        graph.setdefault(a, []).append((b, w))
        graph.setdefault(b, []).append((a, w))
    return graph


# ════════════════════════════════════════════════
# 6. VISUALISATION (requires networkx + matplotlib)
# ════════════════════════════════════════════════

def visualise(
    graph:  dict,
    coords: dict,
    result: dict,
    title:  str = "RouteAI — Optimised Delivery Route"
) -> None:
    """
    Draw the delivery graph and highlight the A*-optimised route.
    Requires: networkx, matplotlib
    """
    if not VISUAL:
        print("[SKIP] Visualisation requires networkx + matplotlib.")
        return

    # ── Build NetworkX graph ──
    G = nx.DiGraph()
    for node, neighbours in graph.items():
        for nb, w in neighbours:
            G.add_edge(node, nb, weight=round(w, 1))

    pos = {n: (c[0], -c[1]) for n, c in coords.items()}  # flip y for screen coords

    # ── Collect route edges ──
    route_edges = set()
    for leg in result['legs']:
        for i in range(len(leg['path']) - 1):
            route_edges.add((leg['path'][i], leg['path'][i+1]))

    depot = result['tour'][0]

    # ── Colour map ──
    node_colours = []
    for n in G.nodes():
        if n == depot:         node_colours.append('#00ff9d')
        elif n in result['tour']: node_colours.append('#00d4ff')
        else:                  node_colours.append('#0a1628')

    edge_colours = ['#00ff9d' if (u,v) in route_edges else '#1a3050' for u,v in G.edges()]
    edge_widths  = [3.0        if (u,v) in route_edges else 0.8       for u,v in G.edges()]

    # ── Plot ──
    fig, ax = plt.subplots(figsize=(12, 8))
    fig.patch.set_facecolor('#020810')
    ax.set_facecolor('#020810')

    nx.draw_networkx_edges(G, pos, ax=ax,
        edge_color=edge_colours, width=edge_widths,
        arrows=True, arrowsize=15, connectionstyle='arc3,rad=0.05')

    nx.draw_networkx_nodes(G, pos, ax=ax,
        node_color=node_colours, node_size=600, linewidths=1.5,
        edgecolors='#00d4ff')

    nx.draw_networkx_labels(G, pos, ax=ax,
        font_color='white', font_size=8, font_family='monospace')

    edge_labels = nx.get_edge_attributes(G, 'weight')
    nx.draw_networkx_edge_labels(G, pos, edge_labels, ax=ax,
        font_color='#4a6080', font_size=7, font_family='monospace')

    # Legend
    legend_items = [
        mpatches.Patch(color='#00ff9d', label=f'Depot ({depot})'),
        mpatches.Patch(color='#00d4ff', label='Delivery Stop'),
        mpatches.Patch(color='#0a1628', label='Intermediate Node'),
        mpatches.Patch(color='#00ff9d', label=f'Optimal Route  ({result["total_distance"]:.1f} units)'),
    ]
    ax.legend(handles=legend_items, loc='upper left',
              facecolor='#0a1628', edgecolor='#0d2444',
              labelcolor='white', fontsize=8)

    ax.set_title(title, color='#00d4ff', fontsize=13, fontfamily='monospace', pad=15)
    ax.axis('off')
    plt.tight_layout()
    plt.savefig('route_output.png', dpi=150, facecolor='#020810')
    print("[SAVED] route_output.png")
    plt.show()


# ════════════════════════════════════════════════
# 7. DEMO — run this file directly
# ════════════════════════════════════════════════

if __name__ == '__main__':

    # ── City graph: 10 nodes, (x, y) pixel coords ──
    COORDS = {
        'DEPOT': (500, 400),
        'A':     (150, 100),
        'B':     (700, 120),
        'C':     (850, 380),
        'D':     (750, 680),
        'E':     (420, 750),
        'F':     (100, 550),
        'G':     (300, 300),
        'H':     (600, 250),
        'I':     (200, 620),
    }

    # ── Edge list: (node_a, node_b, distance) ──
    EDGES = [
        ('DEPOT','A',  380), ('DEPOT','B',  250), ('DEPOT','G',  220),
        ('DEPOT','H',  180), ('DEPOT','F',  450),
        ('A',    'G',  200), ('A',    'B',  550), ('A',    'I',  340),
        ('B',    'H',  140), ('B',    'C',  300), ('B',    'G',  310),
        ('C',    'D',  320), ('C',    'H',  260), ('C',    'DEPOT',420),
        ('D',    'E',  340), ('D',    'C',  320),
        ('E',    'I',  260), ('E',    'F',  350), ('E',    'DEPOT',400),
        ('F',    'I',  200), ('F',    'DEPOT',450),
        ('G',    'H',  250), ('G',    'A',  200),
        ('H',    'B',  140), ('H',    'DEPOT',180),
        ('I',    'F',  200), ('I',    'A',  340),
    ]

    graph = build_graph(EDGES)

    # ── Define delivery stops ──
    delivery_stops = ['A', 'B', 'C', 'D', 'E', 'F']

    # ── Run optimiser ──
    result = optimise_route(graph, depot='DEPOT', stops=delivery_stops, coords=COORDS)

    # ── Visualise ──
    visualise(graph, COORDS, result)