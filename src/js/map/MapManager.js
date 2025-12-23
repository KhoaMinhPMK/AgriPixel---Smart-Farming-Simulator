export class MapManager {
    constructor(containerId) {
        this.containerId = containerId;
        this.map = null;
        this.layers = {
            satellite: null,
            labels: null
        };
    }

    init() {
        // Initialize Leaflet Map
        // Default View: Vietnam (broadly)
        this.map = L.map(this.containerId, {
            zoomControl: false, // We will add custom zoom controls later or position them better
            attributionControl: false 
        }).setView([16.047079, 108.206230], 6); // Da Nang center

        // 1. Base Layer: Esri World Imagery (Satellite)
        this.layers.satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19,
            attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
        }).addTo(this.map);

        // 2. Overlay: Stamen Toner Lines or OSM Hybrid (Optional for labels)
        // Using CartoDB Dark Matter Labels for a clean look
        this.layers.labels = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: 'abcd',
            maxZoom: 20
        }).addTo(this.map);

        // Add Attribution Control (Bottom Right - Clean)
        L.control.attribution({
            position: 'bottomright'
        }).addTo(this.map);

        // Add Zoom Control (Top Right)
        L.control.zoom({
            position: 'topright'
        }).addTo(this.map);

        console.log("Map Initialized");
    }

    flyTo(lat, lng, zoom = 16) {
        this.map.flyTo([lat, lng], zoom, {
            duration: 2 // seconds
        });
    }

    getMap() {
        return this.map;
    }
}
