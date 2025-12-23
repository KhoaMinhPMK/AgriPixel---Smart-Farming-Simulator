export class GridEngine {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');

        // Grid Configuration
        this.cellSize = 20; // Size of one pixel in screen pixels (at zoom 1)
        this.gridData = {}; // Key: "x,y", Value: { type: 'rice', color: '#...' }

        // Viewport State
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;

        // Dragging & Painting State
        this.isDragging = false;
        this.isPainting = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;

        this.currentTool = 'brush'; // Default
        this.labelManager = null;

        // History
        this.history = [];
        this.historyStep = -1;
        this.MAX_HISTORY = 30;

        this.setupEvents();
        this.resize();
    }

    // Initialize a blank grid based on area size
    initSimpleGrid(widthCells, heightCells) {
        this.gridWidth = widthCells;
        this.gridHeight = heightCells;
        this.gridData = {};

        // Reset History
        this.history = [];
        this.historyStep = -1;
        this.saveHistory();

        // Center the grid in view
        this.offsetX = (this.canvas.width - widthCells * this.cellSize) / 2;
        this.offsetY = (this.canvas.height - heightCells * this.cellSize) / 2;

        this.render();
    }

    // History Methods
    saveHistory() {
        // If we are in middle of history, cut off future
        if (this.historyStep < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyStep + 1);
        }

        // Deep clone grid data (Simple JSON clone is fast enough for this scale)
        const snapshot = JSON.parse(JSON.stringify(this.gridData));
        this.history.push(snapshot);

        if (this.history.length > this.MAX_HISTORY) {
            this.history.shift();
        } else {
            this.historyStep++;
        }
        console.log("History Saved. Step:", this.historyStep);
    }

    undo() {
        if (this.historyStep > 0) {
            this.historyStep--;
            this.gridData = JSON.parse(JSON.stringify(this.history[this.historyStep]));
            this.render();
            console.log("Undo to Step:", this.historyStep);
        }
    }

    redo() {
        if (this.historyStep < this.history.length - 1) {
            this.historyStep++;
            this.gridData = JSON.parse(JSON.stringify(this.history[this.historyStep]));
            this.render();
            console.log("Redo to Step:", this.historyStep);
        }
    }

    resize() {
        if (!this.canvas.parentElement) return;
        this.canvas.width = this.canvas.parentElement.offsetWidth;
        this.canvas.height = this.canvas.parentElement.offsetHeight;
        this.render();
    }

    // Main Render Loop
    render() {
        // Clear Canvas
        this.ctx.fillStyle = '#111';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.save();
        this.ctx.translate(this.offsetX, this.offsetY);
        this.ctx.scale(this.scale, this.scale);

        // Draw Grid Background
        if (this.gridWidth && this.gridHeight) {
            const totalW = this.gridWidth * this.cellSize;
            const totalH = this.gridHeight * this.cellSize;

            // Grid Border
            this.ctx.strokeStyle = '#333';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(0, 0, totalW, totalH);

            // Draw Cells
            for (let x = 0; x < this.gridWidth; x++) {
                for (let y = 0; y < this.gridHeight; y++) {
                    const key = `${x},${y}`;
                    const px = x * this.cellSize;
                    const py = y * this.cellSize;

                    // Draw filled cell if data exists
                    if (this.gridData[key]) {
                        this.ctx.fillStyle = this.gridData[key].color;
                        this.ctx.fillRect(px, py, this.cellSize, this.cellSize);
                    }

                    // Draw grid lines
                    this.ctx.strokeStyle = '#222';
                    this.ctx.strokeRect(px, py, this.cellSize, this.cellSize);
                }
            }
        }

        this.ctx.restore();
    }

    zoom(amount) {
        const newScale = this.scale * amount;
        if (newScale > 0.1 && newScale < 5) {
            // Zoom towards center (simplification)
            this.scale = newScale;
            this.render();
        }
    }

    setupEvents() {
        // Window Resize
        window.addEventListener('resize', () => this.resize());

        // Mouse Events for Painting & Panning
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0 && !e.shiftKey) { // Left Click -> Paint
                this.isPainting = true;

                // Save history BEFORE painting sequence starts
                // Important: Flood fill saves separately inside paintAtMouse
                if (this.currentTool === 'brush' || this.currentTool === 'eraser') {
                    this.saveHistory();
                }

                this.paintAtMouse(e);
            } else if (e.button === 1 || (e.button === 0 && e.shiftKey)) { // Middle or Shift+Left -> Pan
                this.isDragging = true;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
            }
        });

        window.addEventListener('mouseup', () => {
            this.isDragging = false;
            this.isPainting = false;
        });

        window.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const dx = e.clientX - this.lastMouseX;
                const dy = e.clientY - this.lastMouseY;
                this.offsetX += dx;
                this.offsetY += dy;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                this.render();
            }

            if (this.isPainting) {
                this.paintAtMouse(e);
            }
        });

        // Wheel Zoom
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.zoom(delta);
        });

        // Prevent Context Menu
        this.canvas.addEventListener('contextmenu', e => e.preventDefault());
    }

    setLabelManager(lm) {
        this.labelManager = lm;
    }

    setTool(tool) {
        this.currentTool = tool; // 'brush', 'eraser', 'bucket'
    }

    paintAtMouse(e) {
        if (!this.gridWidth) return;

        // Calculate Cell Coords
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Apply Inverse Transform
        const gridX = (mouseX - this.offsetX) / this.scale;
        const gridY = (mouseY - this.offsetY) / this.scale;

        const cellX = Math.floor(gridX / this.cellSize);
        const cellY = Math.floor(gridY / this.cellSize);

        // Check Bounds
        if (cellX >= 0 && cellX < this.gridWidth && cellY >= 0 && cellY < this.gridHeight) {

            if (this.currentTool === 'bucket') {
                if (this.isPainting) {
                    this.isPainting = false; // Trigger once
                    const selected = this.labelManager ? this.labelManager.getSelected() : null;
                    if (selected) {
                        this.saveHistory(); // Save before flood fill
                        this.floodFill(cellX, cellY, selected.id, selected.color);
                    }
                }
            }
            else if (this.currentTool === 'eraser') {
                delete this.gridData[`${cellX},${cellY}`];
                this.render();
            } else {
                if (this.labelManager) {
                    const selected = this.labelManager.getSelected();
                    this.paintCell(cellX, cellY, selected.id, selected.color);
                    this.render();
                }
            }
        }
    }

    // Public API for Painting
    paintCell(x, y, type, color) {
        const key = `${x},${y}`;
        this.gridData[key] = { type, color };
    }

    floodFill(startX, startY, newType, newColor) {
        const startKey = `${startX},${startY}`;
        const targetCell = this.gridData[startKey];
        const targetType = targetCell ? targetCell.type : null; // null means empty

        if (targetType === newType) return; // Same color

        const queue = [[startX, startY]];
        const visited = new Set();

        while (queue.length > 0) {
            const [x, y] = queue.pop();
            const key = `${x},${y}`;

            if (visited.has(key)) continue;
            if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) continue;

            const currentCell = this.gridData[key];
            const currentType = currentCell ? currentCell.type : null;

            if (currentType === targetType) {
                // Paint it
                this.gridData[key] = { type: newType, color: newColor };
                visited.add(key);

                // Add neighbors
                queue.push([x + 1, y]);
                queue.push([x - 1, y]);
                queue.push([x, y + 1]);
                queue.push([x, y - 1]);
            }
        }
        this.render();
    }
}
