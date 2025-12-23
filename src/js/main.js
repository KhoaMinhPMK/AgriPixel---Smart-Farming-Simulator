import { MapManager } from './map/MapManager.js';
import { MapTools } from './map/MapTools.js';
import { GridEngine } from './editor/GridEngine.js';
import { LabelManager } from './modules/LabelManager.js';

class App {
    constructor() {
        this.mapManager = new MapManager('map-container');
        this.labelManager = new LabelManager();
    }

    init() {
        // Init Map
        this.mapManager.init();

        // Init Tools
        this.mapTools = new MapTools(this.mapManager);
        this.mapTools.init();

        // Init Editor (Grid Engine)
        this.gridEngine = new GridEngine('pixel-canvas');

        // Render Palette
        this.renderPalette();

        // Pass label manager to grid engine (we'll update GridEngine next)
        this.gridEngine.setLabelManager(this.labelManager);

        // Setup Event Listeners
        this.setupUI();
    }

    renderPalette() {
        const container = document.getElementById('palette-grid');
        if (!container) return;

        container.innerHTML = '';
        this.labelManager.getAll().forEach(label => {
            const item = document.createElement('div');
            item.className = `palette-item ${label.id === this.labelManager.getSelected().id ? 'active' : ''}`;
            item.onclick = () => {
                this.labelManager.select(label.id);
                this.renderPalette(); // Re-render to update active state
                this.gridEngine.setTool('brush'); // Auto switch to brush
                document.getElementById('tool-brush').classList.add('active');
                document.getElementById('tool-eraser').classList.remove('active');
            };

            item.innerHTML = `
                <div class="color-dot" style="background-color: ${label.color}"></div>
                <span class="item-name">${label.name}</span>
            `;
            container.appendChild(item);
        });

        // Tool buttons logic
        const tools = ['brush', 'eraser', 'bucket'];
        tools.forEach(t => {
            const btn = document.getElementById(`tool-${t}`);
            if (btn) {
                btn.onclick = (e) => {
                    this.gridEngine.setTool(t);
                    this.updateToolUI(e.currentTarget);
                };
            }
        });

        // Export Image
        const btnExport = document.getElementById('btn-export-img');
        if (btnExport) {
            btnExport.onclick = () => {
                const canvas = this.gridEngine.canvas;
                const link = document.createElement('a');
                link.download = `farm-snapshot-${Date.now()}.png`;
                link.href = canvas.toDataURL();
                link.click();
            };
        }

        // Undo/Redo UI
        const btnUndo = document.getElementById('btn-undo');
        const btnRedo = document.getElementById('btn-redo');
        if (btnUndo) btnUndo.onclick = () => this.gridEngine.undo();
        if (btnRedo) btnRedo.onclick = () => this.gridEngine.redo();

        // Keyboard Shortcuts
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                this.gridEngine.undo();
            }
            if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                this.gridEngine.redo();
            }
        });
    }

    updateToolUI(activeBtn) {
        document.querySelectorAll('.tool-row .tool-btn').forEach(b => b.classList.remove('active'));
        activeBtn.classList.add('active');
    }

    setupUI() {
        // Toggle Active State on Sidebar
        const navLinks = document.querySelectorAll('.nav-links li');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                navLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');

                const title = link.getAttribute('title');

                if (title) {
                    this.switchMode(title);
                }
            });
        });

        // Convert Button Logic
        const btnConvert = document.getElementById('btn-convert-pixel');
        if (btnConvert) {
            btnConvert.addEventListener('click', () => {
                const layer = this.mapTools.getMainLayer();
                if (!layer) {
                    alert("Please draw an area on the map first!");
                    return;
                }

                // Calculate Bounding Box
                const bounds = layer.getBounds();
                const southWest = bounds.getSouthWest();
                const northEast = bounds.getNorthEast();

                // Estimate size in meters
                const heightMeters = southWest.distanceTo(L.latLng(northEast.lat, southWest.lng));
                const widthMeters = southWest.distanceTo(L.latLng(southWest.lat, northEast.lng));

                console.log(`Region Size: ${widthMeters.toFixed(1)}m x ${heightMeters.toFixed(1)}m`);

                // Assume 1 cell = 2 meters
                const CELL_SIZE_METERS = 2;
                const gridW = Math.ceil(widthMeters / CELL_SIZE_METERS);
                const gridH = Math.ceil(heightMeters / CELL_SIZE_METERS);

                // Switch and Init
                this.switchMode('Editor:Pixel:Mode');
                this.gridEngine.initSimpleGrid(gridW, gridH);
            });
        }

        // Editor Zoom Controls
        const btnZoomIn = document.getElementById('btn-zoom-in');
        const btnZoomOut = document.getElementById('btn-zoom-out');
        if (btnZoomIn) btnZoomIn.addEventListener('click', () => this.gridEngine.zoom(1.2));
        if (btnZoomOut) btnZoomOut.addEventListener('click', () => this.gridEngine.zoom(0.8));

        // Search Mock (Press Enter)
        const searchInput = document.getElementById('location-search');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    const val = searchInput.value;
                    if (val) {
                        console.log(`Searching for: ${val}`);
                        this.mapManager.flyTo(10.036463, 105.787597, 13); // Can Tho
                    }
                }
            });
        }

        // Analysis Button Removed

        // Save/Load Logic
        const btnSave = document.getElementById('nav-save');
        if (btnSave) {
            btnSave.addEventListener('click', (e) => {
                e.preventDefault();
                this.saveFarm();
            });
        }

        const btnLoad = document.getElementById('nav-load');
        const fileInput = document.getElementById('file-input-load');
        if (btnLoad && fileInput) {
            btnLoad.addEventListener('click', (e) => {
                e.preventDefault();
                fileInput.click();
            });

            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = (e) => this.loadFarm(e.target.result);
                reader.readAsText(file);
                fileInput.value = ''; // Reset
            });
        }
    }

    saveFarm() {
        const data = {
            version: '1.0',
            date: new Date().toISOString(),
            gridData: this.gridEngine.gridData,
            gridWidth: this.gridEngine.gridWidth,
            gridHeight: this.gridEngine.gridHeight
            // Could also save Map shapes if we extracted them
        };

        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `pixel-farm-${Date.now()}.json`;
        a.click();

        URL.revokeObjectURL(url);
    }

    loadFarm(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (!data.gridData) throw new Error("Invalid Format");

            // Switch to Editor
            this.switchMode('Editor:Pixel:Mode');

            // Restore Grid
            this.gridEngine.initSimpleGrid(data.gridWidth || 20, data.gridHeight || 20);
            this.gridEngine.gridData = data.gridData;
            this.gridEngine.render();

            alert("Farm loaded successfully!");
        } catch (e) {
            console.error(e);
            alert("Failed to load file. Corrupt or invalid JSON.");
        }
    }

    runAnalysis() {
        const stats = { total: 0 };
        const gridData = this.gridEngine.gridData;

        // 1. Count Pixels
        for (let key in gridData) {
            const cell = gridData[key];
            if (!stats[cell.type]) stats[cell.type] = 0;
            stats[cell.type]++;
            stats.total++;
        }

        if (stats.total === 0) {
            alert("Farm is empty! Plant something first.");
            return;
        }

        // 2. Build HTML Report
        const labels = this.labelManager.getAll();
        let html = '<div class="stats-list">';

        for (let key in stats) {
            if (key === 'total') continue;
            const label = labels.find(l => l.id === key);
            const name = label ? label.name : key;
            const count = stats[key];
            const percent = ((count / stats.total) * 100).toFixed(1);

            html += `
                <div class="stat-item" style="display:flex; justify-content:space-between; margin-bottom:8px; padding-bottom:8px; border-bottom:1px solid rgba(255,255,255,0.05);">
                    <span style="color:${label ? label.color : '#fff'}">${name}</span>
                    <span>${percent}% (${count} cells)</span>
                </div>
            `;
        }

        // 3. Simple AI Recommendation (Mock)
        html += '</div>';

        let recommendation = "Balance looks good.";
        if (stats['rice'] && (stats['rice'] / stats.total > 0.5)) {
            recommendation = "High Rice Monoculture. Consider rotating with Soybeans to improve soil nitrogen.";
        } else if (stats['coffee'] && (stats['coffee'] / stats.total > 0.4)) {
            recommendation = "Coffee plantation detected. Ensure adequate shade trees (Fruit/Forest) are planted nearby.";
        }

        html += `
            <div class="ai-insight" style="margin-top:16px; background:rgba(0,255,157,0.1); padding:12px; border-radius:8px; border-left:3px solid var(--primary-neon);">
                <strong style="color:var(--primary-neon)"><i class="ph ph-sparkle"></i> AI Insight:</strong>
                <p style="font-size:13px; margin-top:4px; color:#ddd;">${recommendation}</p>
            </div>
        `;

        document.getElementById('stats-content').innerHTML = html;
        document.getElementById('panel-stats').classList.remove('hidden');
    }

    switchMode(mode) {
        console.log(`Switched to ${mode}`);
        const mapContainer = document.getElementById('map-container');
        const mapTools = document.getElementById('map-tools');
        const editorContainer = document.getElementById('editor-container');

        // Hide all first
        if (editorContainer) editorContainer.classList.add('hidden');
        if (mapContainer) mapContainer.classList.remove('hidden');
        if (mapTools) mapTools.classList.add('hidden');

        switch (mode) {
            case 'Farm Editor':
                // Show Map Drawing Tools
                if (mapTools) mapTools.classList.remove('hidden');
                break;
            case 'Editor:Pixel:Mode': // Internal mode
                if (mapContainer) mapContainer.classList.add('hidden');
                if (editorContainer) editorContainer.classList.remove('hidden');
                this.gridEngine.resize();
                // Test: Init a sample grid if empty
                if (Object.keys(this.gridEngine.gridData).length === 0) {
                    this.gridEngine.initSimpleGrid(20, 20);
                }
                break;
            case 'Map View':
            default:
                // Just Map
                break;
        }
    }
}

// Start App
document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();

    // Expose app for debugging
    window.agriApp = app;
});
