export class MapTools {
    constructor(mapManager) {
        this.map = mapManager.getMap();
        this.drawnItems = new L.FeatureGroup();
        this.map.addLayer(this.drawnItems);
    }

    init() {
        // Init Leaflet Geoman Controls
        this.map.pm.addControls({
            position: 'bottomleft',
            drawCircle: false,
            drawCircleMarker: false,
            drawMarker: false,
            drawPolyline: false,
            drawText: false,

            drawPolygon: true,
            drawRectangle: true,
            editMode: true,
            dragMode: false,
            cutPolygon: false,
            removalMode: true,
        });

        this.setupStyle();
        this.setupEvents();
        this.loadFromStorage();
    }

    setupStyle() {
        // Custom styling for drawn shapes (Neon Green)
        this.map.pm.setPathOptions({
            color: '#00ff9d',
            fillColor: '#00ff9d',
            fillOpacity: 0.2,
            weight: 2
        });
    }

    setupEvents() {
        // Listen for shape creation
        this.map.on('pm:create', (e) => {
            const layer = e.layer;
            this.drawnItems.addLayer(layer);

            // Prompt for Name (Short timeout to ensure layer is ready)
            setTimeout(() => {
                let name = "Unnamed Area";
                try {
                    const input = prompt("Enter a name for this area:", "Area " + (this.drawnItems.getLayers().length));
                    if (input) name = input;

                    // Attach Tooltip
                    layer.bindTooltip(name, {
                        permanent: true,
                        direction: "center",
                        className: "map-label"
                    }).openTooltip();

                    // attach properties
                    layer.feature = layer.feature || {};
                    layer.feature.type = 'Feature';
                    layer.feature.properties = layer.feature.properties || {};
                    layer.feature.properties.name = name;
                } catch (err) {
                    console.error("Error setting up label:", err);
                }

                this.saveToStorage();
            }, 100);

            // Add events to new layer
            layer.on('pm:edit', (e) => {
                this.saveToStorage();
            });
        });

        // Listen for removal
        this.map.on('pm:remove', (e) => {
            // Geoman removes from map, but we must remove from our FeatureGroup to keep sync
            this.drawnItems.removeLayer(e.layer);
            this.saveToStorage();
        });

        // Listen for Cut (Refreshes layers)
        this.map.on('pm:cut', (e) => {
            this.saveToStorage();
        });
    }

    saveToStorage() {
        try {
            const data = this.drawnItems.toGeoJSON();
            localStorage.setItem('my_farm_map_data', JSON.stringify(data));
            console.log("Map data saved:", data);
            this.renderAreaList();
        } catch (e) {
            console.error("Save failed:", e);
        }
    }

    loadFromStorage() {
        const json = localStorage.getItem('my_farm_map_data');
        if (json) {
            try {
                const data = JSON.parse(json);
                L.geoJSON(data, {
                    onEachFeature: (feature, layer) => {
                        this.drawnItems.addLayer(layer);
                        if (feature.properties && feature.properties.name) {
                            layer.bindTooltip(feature.properties.name, {
                                permanent: true,
                                direction: "center",
                                className: "map-label"
                            });
                        }
                        // Re-attach edit events
                        layer.on('pm:edit', () => this.saveToStorage());
                    },
                    style: {
                        color: '#00ff9d',
                        fillColor: '#00ff9d',
                        fillOpacity: 0.2,
                        weight: 2
                    }
                });
                this.renderAreaList();
            } catch (e) {
                console.error("Failed to load map data", e);
            }
        }
    }

    // Render the list of areas in the UI
    renderAreaList() {
        const container = document.getElementById('area-list');
        if (!container) return;

        container.innerHTML = '';

        const layers = this.drawnItems.getLayers();
        if (layers.length === 0) {
            container.innerHTML = '<div class="placeholder-text" style="color: #888; font-size: 12px; font-style: italic;">No areas drawn yet.</div>';
            return;
        }

        layers.forEach(layer => {
            const name = (layer.feature && layer.feature.properties && layer.feature.properties.name)
                ? layer.feature.properties.name
                : "Unnamed Area";

            const div = document.createElement('div');
            div.className = 'area-item';
            div.style.cssText = `
                padding: 8px;
                background: rgba(255,255,255,0.05);
                border-radius: 6px;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 8px;
                transition: background 0.2s;
                justify-content: space-between; 
            `;

            // ContentDiv (Icon + Name)
            const contentDiv = document.createElement('div');
            contentDiv.style.display = 'flex';
            contentDiv.style.alignItems = 'center';
            contentDiv.style.gap = '8px';
            contentDiv.innerHTML = `<i class="ph ph-map-pin" style="color: var(--primary-neon);"></i> <span style="font-size:13px;">${name}</span>`;

            // Edit Button (Pen)
            const editBtn = document.createElement('button');
            editBtn.innerHTML = '<i class="ph ph-pencil-simple"></i>';
            editBtn.title = "Rename Area";
            editBtn.style.cssText = `
                background: none;
                border: none;
                color: #aaa;
                cursor: pointer;
                padding: 4px;
                border-radius: 4px;
                display: flex;
            `;
            editBtn.onmouseover = () => { editBtn.style.color = '#fff'; editBtn.style.background = 'rgba(255,255,255,0.1)'; };
            editBtn.onmouseout = () => { editBtn.style.color = '#aaa'; editBtn.style.background = 'none'; };

            editBtn.onclick = (e) => {
                e.stopPropagation(); // Prevent zoom
                const newName = prompt("Rename Area:", name);
                if (newName && newName.trim() !== "") {
                    // Update Property
                    layer.feature.properties.name = newName;

                    // Update Tooltip
                    layer.unbindTooltip();
                    layer.bindTooltip(newName, {
                        permanent: true,
                        direction: "center",
                        className: "map-label"
                    }).openTooltip();

                    // Save & Re-render
                    this.saveToStorage();
                }
            };

            div.appendChild(contentDiv);
            div.appendChild(editBtn);

            div.onmouseover = () => { div.style.background = 'rgba(255,255,255,0.15)'; };
            div.onmouseout = () => { div.style.background = 'rgba(255,255,255,0.05)'; };

            div.onclick = () => {
                this.map.flyToBounds(layer.getBounds(), { padding: [50, 50], duration: 1.5 });
            };

            container.appendChild(div);
        });
    }

    // Export current shapes as GeoJSON (for saving later)
    exportGeoJSON() {
        return this.drawnItems.toGeoJSON();
    }

    // Get the main polygon (assuming single farm area for now)
    getMainLayer() {
        const layers = this.drawnItems.getLayers();
        if (layers.length === 0) return null;
        // Return only the first non-empty polygon
        // In real app, might let user select active one
        return layers[0];
    }
}
