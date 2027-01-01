# Coffee shop website

Static site: no build step, no server code.

## Structure
- index.html            page markup
- css/                  base, sections, responsive
- js/config.js          name, contacts, hours, menu, prices
- js/scene/             3D cup (three.js from cdnjs)
- js/ui/                brewing animation, menu, sound

## Run locally (PowerShell)
    winget install Python.Python.3.12
    cd $HOME\Downloads\coffee-site
    python -m http.server 8080
Open http://localhost:8080 (or just double-click index.html). Internet is required for fonts and three.js.

## Deploy (GitHub Pages)
Double-click deploy.bat. Result: https://dilshoddev1.github.io/coffee-shop/
