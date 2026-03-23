import os
import re

def process_file(filepath, replacements):
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}")
        return
        
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
        
    for old, new in replacements:
        content = content.replace(old, new)
        
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Updated {filepath}")

# 1. Update style.css
css_replacements = [
    # Root variables
    ("--bg: #020810;", "--bg: #f8fafc;"),
    ("--surface: #060f1e;", "--surface: #ffffff;"),
    ("--card: #0a1628;", "--card: #ffffff;"),
    ("--border: #0d2444;", "--border: #e2e8f0;"),
    ("--accent: #00d4ff;", "--accent: #3b82f6;"),     # Blue
    ("--accent2: #7b2fff;", "--accent2: #8b5cf6;"),   # Purple
    ("--accent3: #00ff9d;", "--accent3: #10b981;"),   # Emerald
    ("--warn: #ff6b35;", "--warn: #f97316;"),         # Orange
    ("--text: #c8e0ff;", "--text: #0f172a;"),         # Dark slate
    ("--muted: #4a6080;", "--muted: #64748b;"),       # Slate
    ("--glow: 0 0 20px rgba(0, 212, 255, 0.4);", "--glow: 0 10px 25px rgba(59, 130, 246, 0.15);"),
    ("--glow2: 0 0 20px rgba(123, 47, 255, 0.4);", "--glow2: 0 10px 25px rgba(139, 92, 246, 0.15);"),
    ("--glow3: 0 0 20px rgba(0, 255, 157, 0.3);", "--glow3: 0 10px 25px rgba(16, 185, 129, 0.15);"),
    
    # Specific elements
    ("color: #fff;", "color: #0f172a;"), # Hero line 1 etc
    ("color: #fff", "color: #0f172a"),
    
    # Overlays
    ("rgba(0, 0, 0, 0.06)", "rgba(255, 255, 255, 0.4)"), # scanline
    ("opacity: 0.03", "opacity: 0.01"),                  # noise filter
    ("rgba(2, 8, 16, 0.8)", "rgba(255, 255, 255, 0.8)"), # Nav bar
    ("rgba(13, 36, 68, 0.8)", "rgba(226, 232, 240, 0.8)"), # Nav border
    ("rgba(0, 212, 255, 0.04)", "rgba(59, 130, 246, 0.06)"),
    ("rgba(123, 47, 255, 0.08)", "rgba(139, 92, 246, 0.08)"),
    ("rgba(0, 255, 157, 0.05)", "rgba(16, 185, 129, 0.08)"),
    ("rgba(0, 212, 255, 0.07)", "rgba(59, 130, 246, 0.08)"),
    ("rgba(0, 0, 0, 0.5)", "rgba(15, 23, 42, 0.1)"), # card hover shadow
    ("rgba(0, 0, 0, 0.3)", "rgba(241, 245, 249, 1)"), # formula background & code complexity table
    ("rgba(0, 0, 0, 0.2)", "rgba(248, 250, 252, 1)"), # formula item
    ("background: #010509;", "background: #f1f5f9;"), # Code block
    ("color: rgba(74, 96, 128, 0.3);", "color: rgba(100, 116, 139, 0.3);"), # zero cells
]

process_file('c:\\Users\\raksh\\OneDrive\\Desktop\\AI_project\\style.css', css_replacements)

# 2. Update index.html
html_replacements = [
    ("color:#fff;", "color:var(--text);"), # e.g Traveling Salesman Problem
    ("color:#fff", "color:var(--text)"), # Other #fff references
    ("color: #fff;", "color: var(--text);"),
]

process_file('c:\\Users\\raksh\\OneDrive\\Desktop\\AI_project\\index.html', html_replacements)

# 3. Update main.js
js_replacements = [
    ("#ffeb00", "#eab308"),                          # yellow in open set
    ("#00ff9d", "#10b981"),                          # green depot
    ("#00d4ff", "#3b82f6"),                          # blue active
    ("#7b2fff", "#8b5cf6"),                          # purple closed
    ("#4a6080", "#abaeb5"),                          # muted for logging
    ("rgba(255,235,0,0.15)", "rgba(234,179,8,0.2)"), # yellow bg
    ("rgba(0,255,157,0.15)", "rgba(16,185,129,0.2)"),# green bg
    ("rgba(0,212,255,0.15)", "rgba(59,130,246,0.2)"),# blue bg
    ("rgba(123,47,255,0.15)","rgba(139,92,246,0.2)"),# purple bg
    ("rgba(0,212,255,0.08)", "rgba(59,130,246,0.1)"),# unvisited normal
    ("rgba(0,212,255,0.4)",  "rgba(59,130,246,0.4)"),# unvisited border
    ("rgba(13,36,68,0.9)",   "rgba(148,163,184,0.6)"),# line edge
    ("rgba(0,212,255,0.04)", "rgba(148,163,184,0.2)"),# grid line
    ("rgba(74,96,128,0.7)",  "rgba(100,116,139,0.9)"),# text stroke weight
    ("rgba(74,96,128,0.8)",  "rgba(100,116,139,0.9)"),# text stroke weight hero
    ("rgba(74,96,128,0.9)",  "rgba(100,116,139,0.9)"),# g text
]

process_file('c:\\Users\\raksh\\OneDrive\\Desktop\\AI_project\\main.js', js_replacements)
print("Complete.")
