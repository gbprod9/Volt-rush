#!/usr/bin/env python3
"""Assemble le projet en un seul fichier HTML autonome : python3 build.py"""
import re, pathlib
root = pathlib.Path(__file__).parent
html = (root/'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n'+(root/'style.css').read_text()+'</style>')
html = re.sub(r'<script src="(js/[^"]+)"></script>', lambda m: '<script>\n'+(root/m[1]).read_text()+'</script>', html)
(root/'volt-rush.html').write_text(html)
print('OK -> volt-rush.html')
