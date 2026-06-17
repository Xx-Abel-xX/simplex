// MOTOR GRÁFICO GEOMÉTRICO (RENDERIZADOR DE REGIÓN FACTIBLE EN SVG)

class FeasibleRegionChart {
    constructor(svgId) {
        this.svg = document.getElementById(svgId);
        
        // Elementos cacheables de SVG
        this.gridGroup = document.getElementById("grid-group");
        this.feasiblePolygon = document.getElementById("feasible-polygon");
        this.linesGroup = document.getElementById("lines-group");
        this.verticesGroup = document.getElementById("vertices-group");
        this.pathPolyline = document.getElementById("simplex-path");
        this.activeVertex = document.getElementById("active-vertex");
        this.axisX = document.getElementById("axis-x");
        this.axisY = document.getElementById("axis-y");
        
        this.width = 500;
        this.height = 500;
        this.padding = 60; // Margen para las etiquetas de los ejes
        
        this.maxRange = 15; // Rango máximo por defecto para los ejes x1, x2
        
        this.constraints = [];
        this.objCoeffs = [];
        this.type = "max";
        
        this.vertices = []; // [{x: x1, y: x2, feasible: true, Z: val, label: 'A'}]
    }

    // MAPEAR COORDENADAS MATEMÁTICAS A COORDENADAS DE PIXELES EN SVG
    // El eje Y matemático va hacia arriba, pero en SVG va hacia abajo.
    mapX(xVal) {
        const scale = (this.width - 2 * this.padding) / this.maxRange;
        return this.padding + xVal * scale;
    }

    mapY(yVal) {
        const scale = (this.height - 2 * this.padding) / this.maxRange;
        // Restar de height - padding para invertir el eje vertical
        return this.height - this.padding - yVal * scale;
    }

    // CARGAR MODELO Y CALCULAR VÉRTICES
    setModel(type, objCoeffs, constraints) {
        this.type = type;
        this.objCoeffs = objCoeffs;
        this.constraints = constraints;
        
        this.calculateFeasibleRegion();
        this.draw();
    }

    calculateFeasibleRegion() {
        this.vertices = [];
        const lines = [];

        // 1. Añadir las rectas limitantes de los ejes cartesianos: x1 = 0, x2 = 0
        lines.push({ a: 1, b: 0, c: 0, isAxis: true }); // Eje Y (x1 = 0)
        lines.push({ a: 0, b: 1, c: 0, isAxis: true }); // Eje X (x2 = 0)

        // 2. Añadir las rectas de restricción: a*x1 + b*x2 = c
        this.constraints.forEach((constr, i) => {
            lines.push({
                a: constr.coeffs[0],
                b: constr.coeffs[1],
                c: constr.rhs,
                sign: constr.sign,
                label: `R${i + 1}`,
                isAxis: false
            });
        });

        // 3. Encontrar TODOS los puntos de intersección entre cualquier par de rectas
        const intersectionPoints = [];
        for (let i = 0; i < lines.length; i++) {
            for (let j = i + 1; j < lines.length; j++) {
                const pt = this.getIntersection(lines[i], lines[j]);
                if (pt) {
                    intersectionPoints.push(pt);
                }
            }
        }

        // 4. Filtrar puntos duplicados (con cierta tolerancia de punto flotante)
        const uniquePoints = [];
        intersectionPoints.forEach(pt => {
            const isDuplicate = uniquePoints.some(upt => 
                Math.abs(upt.x - pt.x) < 1e-4 && Math.abs(upt.y - pt.y) < 1e-4
            );
            if (!isDuplicate) {
                uniquePoints.push(pt);
            }
        });

        // 5. Determinar la factibilidad de cada intersección única
        uniquePoints.forEach(pt => {
            let feasible = true;
            
            // Debe cumplir con no negatividad
            if (pt.x < -1e-4 || pt.y < -1e-4) {
                feasible = false;
            }
            
            // Debe cumplir con todas las restricciones del modelo
            this.constraints.forEach(constr => {
                const value = constr.coeffs[0] * pt.x + constr.coeffs[1] * pt.y;
                if (constr.sign === "<=" && value > constr.rhs + 1e-4) {
                    feasible = false;
                } else if (constr.sign === ">=" && value < constr.rhs - 1e-4) {
                    feasible = false;
                } else if (constr.sign === "=" && Math.abs(value - constr.rhs) > 1e-4) {
                    feasible = false;
                }
            });

            // Calcular el valor de Z para este vértice
            const Z = this.objCoeffs[0] * pt.x + this.objCoeffs[1] * pt.y;

            this.vertices.push({
                x: pt.x,
                y: pt.y,
                feasible: feasible,
                Z: Z
            });
        });

        // 6. Determinar el rango de los ejes para que el gráfico quede bien encuadrado
        let maxVal = 5; // Mínimo rango por defecto
        this.vertices.forEach(v => {
            // Solo escalamos con intersecciones que estén a una distancia razonable (evitar infinitos)
            if (v.x < 100 && v.y < 100) {
                if (v.x > maxVal) maxVal = v.x;
                if (v.y > maxVal) maxVal = v.y;
            }
        });
        this.maxRange = Math.ceil(maxVal * 1.25); // Añadir 25% de holgura visual
        if (this.maxRange % 2 !== 0) this.maxRange++; // Hacerlo par para divisiones bonitas
    }

    getIntersection(l1, l2) {
        // Determinante
        const D = l1.a * l2.b - l2.a * l1.b;
        if (Math.abs(D) < 1e-9) return null; // Rectas paralelas
        
        const x = (l1.c * l2.b - l2.c * l1.b) / D;
        const y = (l1.a * l2.c - l2.a * l1.c) / D;
        
        return { x: x, y: y };
    }

    // ORDENAR VÉRTICES GEOMÉTRICAMENTE PARA DIBUJAR EL POLÍGONO FACTIBLE
    getSortedFeasibleVertices() {
        const feasible = this.vertices.filter(v => v.feasible);
        if (feasible.length === 0) return [];
        
        // Calcular el centroide del conjunto de puntos
        let cx = 0, cy = 0;
        feasible.forEach(v => {
            cx += v.x;
            cy += v.y;
        });
        cx /= feasible.length;
        cy /= feasible.length;
        
        // Ordenar angularmente respecto al centroide (sentido antihorario)
        return feasible.sort((a, b) => {
            const angleA = Math.atan2(a.y - cy, a.x - cx);
            const angleB = Math.atan2(b.y - cy, b.x - cx);
            return angleA - angleB;
        });
    }

    // DIBUJAR TODO EL LIENZO SVG
    draw() {
        // Limpiar elementos dinámicos anteriores
        this.gridGroup.innerHTML = "";
        this.linesGroup.innerHTML = "";
        this.verticesGroup.innerHTML = "";
        
        // 1. Dibujar ejes principales
        this.axisX.setAttribute("x1", this.mapX(0));
        this.axisX.setAttribute("y1", this.mapY(0));
        this.axisX.setAttribute("x2", this.mapX(this.maxRange));
        this.axisX.setAttribute("y2", this.mapY(0));
        
        this.axisY.setAttribute("x1", this.mapX(0));
        this.axisY.setAttribute("y1", this.mapY(0));
        this.axisY.setAttribute("x2", this.mapX(0));
        this.axisY.setAttribute("y2", this.mapY(this.maxRange));

        // 2. Dibujar cuadrícula y etiquetas de ejes
        const step = this.maxRange / 6;
        for (let i = 0; i <= this.maxRange; i += step) {
            const x = this.mapX(i);
            const y = this.mapY(i);
            
            // Líneas de cuadrícula verticales
            if (i > 0) {
                const lineV = document.createElementNS("http://www.w3.org/2000/svg", "line");
                lineV.setAttribute("x1", x);
                lineV.setAttribute("y1", this.mapY(0));
                lineV.setAttribute("x2", x);
                lineV.setAttribute("y2", this.mapY(this.maxRange));
                lineV.setAttribute("class", "grid-line");
                this.gridGroup.appendChild(lineV);
                
                // Etiquetas de X
                const textX = document.createElementNS("http://www.w3.org/2000/svg", "text");
                textX.setAttribute("x", x);
                textX.setAttribute("y", this.mapY(0) + 18);
                textX.setAttribute("text-anchor", "middle");
                textX.setAttribute("font-size", "11px");
                textX.setAttribute("fill", "#aeaeb2");
                textX.textContent = SimplexSolver.formatFloat(i);
                this.gridGroup.appendChild(textX);
            }
            
            // Líneas de cuadrícula horizontales
            if (i > 0) {
                const lineH = document.createElementNS("http://www.w3.org/2000/svg", "line");
                lineH.setAttribute("x1", this.mapX(0));
                lineH.setAttribute("y1", y);
                lineH.setAttribute("x2", this.mapX(this.maxRange));
                lineH.setAttribute("y2", y);
                lineH.setAttribute("class", "grid-line");
                this.gridGroup.appendChild(lineH);
                
                // Etiquetas de Y
                const textY = document.createElementNS("http://www.w3.org/2000/svg", "text");
                textY.setAttribute("x", this.mapX(0) - 12);
                textY.setAttribute("y", y + 4);
                textY.setAttribute("text-anchor", "end");
                textY.setAttribute("font-size", "11px");
                textY.setAttribute("fill", "#aeaeb2");
                textY.textContent = SimplexSolver.formatFloat(i);
                this.gridGroup.appendChild(textY);
            }
        }
        
        // Escribir títulos de ejes
        const labelX = document.createElementNS("http://www.w3.org/2000/svg", "text");
        labelX.setAttribute("x", this.mapX(this.maxRange / 2));
        labelX.setAttribute("y", this.height - 15);
        labelX.setAttribute("text-anchor", "middle");
        labelX.setAttribute("font-weight", "600");
        labelX.setAttribute("font-size", "12px");
        labelX.setAttribute("fill", "#6e6e73");
        labelX.textContent = "x\u2081";
        this.gridGroup.appendChild(labelX);
        
        const labelY = document.createElementNS("http://www.w3.org/2000/svg", "text");
        labelY.setAttribute("x", 15);
        labelY.setAttribute("y", this.mapY(this.maxRange / 2));
        labelY.setAttribute("text-anchor", "middle");
        labelY.setAttribute("font-weight", "600");
        labelY.setAttribute("font-size", "12px");
        labelY.setAttribute("fill", "#6e6e73");
        labelY.setAttribute("transform", `rotate(-90, 15, ${this.mapY(this.maxRange / 2)})`);
        labelY.textContent = "x\u2082";
        this.gridGroup.appendChild(labelY);

        // 3. Dibujar el polígono factible
        const sortedFeasible = this.getSortedFeasibleVertices();
        if (sortedFeasible.length > 0) {
            const pointsString = sortedFeasible.map(v => `${this.mapX(v.x)},${this.mapY(v.y)}`).join(" ");
            this.feasiblePolygon.setAttribute("points", pointsString);
            this.feasiblePolygon.style.display = "block";
        } else {
            this.feasiblePolygon.style.display = "none";
        }

        // 4. Dibujar las rectas de restricción
        this.constraints.forEach((constr, i) => {
            const a = constr.coeffs[0];
            const b = constr.coeffs[1];
            const c = constr.rhs;
            
            let x1 = 0, y1 = 0, x2 = 0, y2 = 0;
            
            if (Math.abs(b) < 1e-9) {
                // Recta vertical (x1 = c/a)
                x1 = c / a; y1 = 0;
                x2 = c / a; y2 = this.maxRange;
            } else if (Math.abs(a) < 1e-9) {
                // Recta horizontal (x2 = c/b)
                x1 = 0; y1 = c / b;
                x2 = this.maxRange; y2 = c / b;
            } else {
                // Recta oblicua. Intersección con los ejes del gráfico
                x1 = 0; y1 = c / b;
                x2 = c / a; y2 = 0;
            }
            
            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", this.mapX(x1));
            line.setAttribute("y1", this.mapY(y1));
            line.setAttribute("x2", this.mapX(x2));
            line.setAttribute("y2", this.mapY(y2));
            line.setAttribute("class", "constraint-line");
            
            // Color de cada restricción diferente
            const colors = ["#00d2ff", "#ff007f", "#ffaa00", "#a855f7", "#3b82f6"];
            const color = colors[i % colors.length];
            line.setAttribute("stroke", color);
            
            if (constr.sign === "=") {
                line.setAttribute("stroke-width", "3");
            } else {
                line.setAttribute("stroke-width", "2");
            }
            this.linesGroup.appendChild(line);
            
            // Añadir etiqueta del nombre de la restricción
            const labelXPos = Math.abs(b) < 1e-9 ? x1 : 2;
            const labelYPos = Math.abs(b) < 1e-9 ? this.maxRange * 0.9 : (c - a * labelXPos) / b;
            
            if (labelYPos >= 0 && labelYPos <= this.maxRange) {
                const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
                text.setAttribute("x", this.mapX(labelXPos) + 8);
                text.setAttribute("y", this.mapY(labelYPos) - 8);
                text.setAttribute("class", "constraint-line-label");
                text.setAttribute("fill", color);
                text.textContent = `R${i + 1}`;
                this.linesGroup.appendChild(text);
            }
        });

        // 5. Dibujar los círculos de los vértices candidatos
        let charCode = 65; // A = 65
        this.vertices.forEach(v => {
            if (v.x >= 0 && v.x <= this.maxRange && v.y >= 0 && v.y <= this.maxRange) {
                const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
                circle.setAttribute("cx", this.mapX(v.x));
                circle.setAttribute("cy", this.mapY(v.y));
                circle.setAttribute("r", "5");
                circle.setAttribute("class", "vertex-circle");
                
                v.label = String.fromCharCode(charCode++);
                
                if (v.feasible) {
                    circle.style.stroke = "#6366f1";
                } else {
                    circle.style.stroke = "#ff3b30";
                }
                
                this.verticesGroup.appendChild(circle);
                
                // Añadir etiqueta de letra del vértice
                const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
                label.setAttribute("x", this.mapX(v.x) + 8);
                label.setAttribute("y", this.mapY(v.y) - 8);
                label.setAttribute("class", "vertex-label");
                label.textContent = v.label;
                this.verticesGroup.appendChild(label);
            }
        });
    }

    // AJUSTAR POSICIÓN DEL PUNTO ACTIVO PULSANTE
    setActivePoint(x1, x2) {
        if (x1 === undefined || x2 === undefined || isNaN(x1) || isNaN(x2)) {
            this.activeVertex.setAttribute("cx", -100);
            this.activeVertex.setAttribute("cy", -100);
            return;
        }
        
        // Mapear coordenadas reales a píxeles
        const cx = this.mapX(x1);
        const cy = this.mapY(x2);
        
        this.activeVertex.setAttribute("cx", cx);
        this.activeVertex.setAttribute("cy", cy);
        
        // Darle un efecto visual de transición sutil
        this.activeVertex.style.display = "block";
    }

    setPath(points) {
        if (!this.pathPolyline) return;

        const safePoints = (points || []).filter(point => {
            return Number.isFinite(point.x) && Number.isFinite(point.y);
        });

        if (safePoints.length < 2) {
            this.pathPolyline.setAttribute("points", "");
            return;
        }

        const path = safePoints
            .map(point => `${this.mapX(point.x)},${this.mapY(point.y)}`)
            .join(" ");

        this.pathPolyline.setAttribute("points", path);
    }

    hideActivePoint() {
        this.activeVertex.style.display = "none";
    }
}
