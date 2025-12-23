export class LabelManager {
    constructor() {
        this.labels = [
            { id: 'rice', name: 'Lúa nước (Rice)', color: '#4caf50' }, // Green
            { id: 'coffee', name: 'Cà phê (Coffee)', color: '#795548' }, // Brown
            { id: 'corn', name: 'Ngô (Corn)', color: '#ffeb3b' }, // Yellow
            { id: 'fruit', name: 'Cây ăn quả (Fruit)', color: '#ff9800' }, // Orange
            { id: 'water', name: 'Mặt nước (Water)', color: '#2196f3' }, // Blue
            { id: 'soil', name: 'Đất trống (Soil)', color: '#9e9e9e' }, // Grey
            { id: 'path', name: 'Đường đi (Path)', color: '#607d8b' } // Blue Grey
        ];
        this.selectedLabel = this.labels[0]; // Default
    }

    getAll() {
        return this.labels;
    }

    select(id) {
        const found = this.labels.find(l => l.id === id);
        if (found) {
            this.selectedLabel = found;
            return true;
        }
        return false;
    }

    getSelected() {
        return this.selectedLabel;
    }

    getColor(id) {
        const l = this.labels.find(l => l.id === id);
        return l ? l.color : '#000';
    }
}
