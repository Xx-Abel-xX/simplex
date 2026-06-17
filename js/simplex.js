// MOTOR MATEMÁTICO DEL MÉTODO SIMPLEX (CON SOPORTE PARA LA GRAN M)

class SimplexSolver {
    constructor(type, objCoeffs, constraints) {
        this.type = type; // "max" o "min"
        this.objCoeffs = objCoeffs; // [c1, c2, ...]
        this.constraints = constraints; // [{coeffs: [1,1], sign: '>=', rhs: 8}, ...]
        
        this.steps = [];
        this.numDecVars = objCoeffs.length; // Auto-detectado
        this.numConstraints = constraints.length;
        
        // Build headers dynamically: Base, x1, x2, ... xN
        this.headers = ["Base"];
        for (let i = 1; i <= this.numDecVars; i++) {
            this.headers.push(`x${i}`);
        }
        this.baseVars = []; // Nombres de las variables básicas de cada fila
        
        // Identificar variables auxiliares
        this.slacks = [];      // {index: colIndex, constraint: constrIndex}
        this.surpluses = [];   // {index: colIndex, constraint: constrIndex}
        this.artificials = [];  // {index: colIndex, constraint: constrIndex}
        
        this.initializeVariables();
    }

    // ARITMÉTICA VECTORIAL PARA EL FORMATO [Coef_M, Coef_Constante]
    static add(v1, v2) {
        return [v1[0] + v2[0], v1[1] + v2[1]];
    }

    static sub(v1, v2) {
        return [v1[0] - v2[0], v1[1] - v2[1]];
    }

    static mul(v, scalar) {
        return [v[0] * scalar, v[1] * scalar];
    }

    static div(v, scalar) {
        if (Math.abs(scalar) < 1e-9) return [0, 0];
        return [v[0] / scalar, v[1] / scalar];
    }

    static compare(v1, v2) {
        // Compara primero el coeficiente de M
        if (Math.abs(v1[0] - v2[0]) > 1e-9) {
            return v1[0] - v2[0];
        }
        // Si son iguales, compara la parte constante
        if (Math.abs(v1[1] - v2[1]) > 1e-9) {
            return v1[1] - v2[1];
        }
        return 0;
    }

    static formatFloat(num) {
        if (Math.abs(num - Math.round(num)) < 1e-9) {
            return Math.round(num).toString();
        }
        return num.toFixed(2).replace(/\.?0+$/, "");
    }

    static formatCell(v) {
        const coeffM = v[0];
        const coeffConst = v[1];
        
        const hasM = Math.abs(coeffM) > 1e-9;
        const hasConst = Math.abs(coeffConst) > 1e-9;
        
        if (!hasM && !hasConst) return "0";
        
        let mPart = "";
        if (hasM) {
            if (Math.abs(coeffM - 1) < 1e-9) {
                mPart = "M";
            } else if (Math.abs(coeffM + 1) < 1e-9) {
                mPart = "-M";
            } else {
                mPart = this.formatFloat(coeffM) + "M";
            }
        }
        
        let constPart = "";
        if (hasConst) {
            constPart = this.formatFloat(coeffConst);
        }
        
        if (hasM && hasConst) {
            if (coeffConst > 0) {
                return `${mPart} + ${constPart}`;
            } else {
                return `${mPart} - ${this.formatFloat(Math.abs(coeffConst))}`;
            }
        }
        
        return hasM ? mPart : constPart;
    }

    initializeVariables() {
        let slackCount = 1;
        let surplusCount = 1;
        let artificialCount = 1;
        
        let colIndex = 1 + this.numDecVars; // Base + decision vars

        // Determinar qué variables agregar según el signo de la restricción
        this.constraints.forEach((constr, i) => {
            if (constr.sign === "<=") {
                const varName = `s${slackCount++}`;
                this.headers.push(varName);
                this.slacks.push({ name: varName, colIndex: colIndex++, constraintIndex: i });
                this.baseVars.push(varName);
            } else if (constr.sign === ">=") {
                const surplusName = `s${slackCount++}`; // Representa el exceso
                const artificialName = `a${artificialCount++}`;
                
                this.headers.push(surplusName);
                this.surpluses.push({ name: surplusName, colIndex: colIndex++, constraintIndex: i });
                
                this.headers.push(artificialName);
                this.artificials.push({ name: artificialName, colIndex: colIndex++, constraintIndex: i });
                
                this.baseVars.push(artificialName); // La artificial entra a la base inicial
            } else if (constr.sign === "=") {
                const artificialName = `a${artificialCount++}`;
                this.headers.push(artificialName);
                this.artificials.push({ name: artificialName, colIndex: colIndex++, constraintIndex: i });
                
                this.baseVars.push(artificialName); // La artificial entra a la base inicial
            }
        });

        this.headers.push("Solución"); // Última columna (RHS)
    }

    solve() {
        this.steps = [];
        
        // 1. Construir Tabla Pre-Inicial
        const numCols = this.headers.length;
        const numRows = this.numConstraints + 1; // Fila Z + restricciones
        
        let matrix = Array(numRows).fill(null).map(() => Array(numCols).fill(null).map(() => [0, 0]));
        
        // Llenar Fila Z pre-inicial
        // Z - c1*x1 - c2*x2 - ... + M*a_i = 0
        for (let v = 0; v < this.numDecVars; v++) {
            matrix[0][v + 1] = [0, -this.objCoeffs[v]];
        }
        
        this.artificials.forEach(art => {
            if (this.type === "max") {
                matrix[0][art.colIndex] = [1, 0]; // +M
            } else {
                matrix[0][art.colIndex] = [-1, 0]; // -M
            }
        });
        
        // Llenar restricciones
        this.constraints.forEach((constr, i) => {
            const rowIndex = i + 1;
            for (let v = 0; v < this.numDecVars; v++) {
                matrix[rowIndex][v + 1] = [0, constr.coeffs[v] || 0];
            }
            
            // Llenar variables de holgura/exceso en su celda
            this.slacks.forEach(slack => {
                if (slack.constraintIndex === i) {
                    matrix[rowIndex][slack.colIndex] = [0, 1];
                }
            });
            
            this.surpluses.forEach(surp => {
                if (surp.constraintIndex === i) {
                    matrix[rowIndex][surp.colIndex] = [0, -1];
                }
            });
            
            // Llenar variables artificiales
            this.artificials.forEach(art => {
                if (art.constraintIndex === i) {
                    matrix[rowIndex][art.colIndex] = [0, 1];
                }
            });
            
            // Solución (RHS)
            matrix[rowIndex][numCols - 1] = [0, constr.rhs];
        });

        // Registrar Tabla Pre-Inicial
        this.steps.push({
            stepIndex: 0,
            title: "Tabla Pre-Inicial",
            badge: "Inicialización",
            type: "pre-initial",
            matrix: this.cloneMatrix(matrix),
            headers: [...this.headers],
            baseVars: [...this.baseVars],
            pivotCol: -1,
            pivotRow: -1,
            rowOperations: [],
            explanation: `
                <h4>Paso 3: Construcción de la Tabla Pre-Inicial</h4>
                <p>Ubicamos los coeficientes del modelo matemático en la matriz simplex. Las variables básicas que inician la solución son las variables de holgura (que representan recurso sobrante) y las artificiales (que sirven de punto de partida para restricciones de mayor o igual o igualdad absoluta).</p>
                <p>Notar que las variables artificiales en la fila Z tienen un coeficiente penalizado con <strong>${this.type === "max" ? "+M" : "-M"}</strong>.</p>
            `
        });

        // 2. Si hay variables artificiales, hacer Paso de Preparación
        let currentMatrix = this.cloneMatrix(matrix);
        let currentBaseVars = [...this.baseVars];
        
        if (this.artificials.length > 0) {
            let rowOps = [];
            this.artificials.forEach(art => {
                const artRowIndex = art.constraintIndex + 1;
                const artVarName = art.name;
                
                // Operación: Fila Z = Fila Z + M * Fila art (para Minimización)
                // Operación: Fila Z = Fila Z - M * Fila art (para Maximización)
                const multiplier = this.type === "max" ? -1 : 1;
                
                for (let col = 1; col < numCols; col++) {
                    const rowArtValue = currentMatrix[artRowIndex][col]; // [0, valor]
                    // Multiplicamos el valor de la fila artificial por M (es decir, va a la componente M del vector)
                    const termToAdd = [rowArtValue[1] * multiplier, 0];
                    currentMatrix[0][col] = SimplexSolver.add(currentMatrix[0][col], termToAdd);
                }
                
                rowOps.push(`Fila Z = Fila Z ${this.type === "max" ? "-" : "+"} M × (Fila ${artVarName})`);
            });

            this.steps.push({
                stepIndex: 1,
                title: "Paso de Preparación",
                badge: "Preparación",
                type: "preparation",
                matrix: this.cloneMatrix(currentMatrix),
                headers: [...this.headers],
                baseVars: [...currentBaseVars],
                pivotCol: -1,
                pivotRow: -1,
                rowOperations: rowOps,
                explanation: `
                    <h4>Paso 4: Eliminación de Variables Artificiales en la fila Z</h4>
                    <p>Por reglas de la matriz simplex, toda variable que se encuentra en la base debe tener un coeficiente de <strong>cero</strong> en la fila del objetivo (Z).</p>
                    <p>Para lograrlo, aplicamos operaciones elementales sumando o restando las filas de las restricciones de las variables artificiales multiplicadas por <strong>M</strong> a la fila Z:
                       $$\\text{Nueva Fila } Z = \\text{Fila } Z \\text{ (Anterior)} ${this.type === "max" ? "-" : "+"} M \\times (\\text{Fila de la variable artificial})$$
                    </p>
                `
            });
        }

        // 3. Bucle Principal de Iteraciones
        let iteration = 1;
        let solved = false;
        const maxIterations = 20;

        while (!solved && iteration <= maxIterations) {
            const stepIndex = this.steps.length;
            const zRow = currentMatrix[0];
            
            // A. Buscar Columna Pivote (Variable de Entrada)
            let pivotCol = -1;
            
            if (this.type === "max") {
                // Maximización Directa: Entra la variable con el coeficiente MÁS NEGATIVO en la fila de Z
                let minVal = [0, 0];
                for (let col = 1; col < numCols - 1; col++) {
                    const cellVal = zRow[col];
                    if (SimplexSolver.compare(cellVal, minVal) < 0) {
                        minVal = cellVal;
                        pivotCol = col;
                    }
                }
            } else {
                // Minimización Directa: Entra la variable con el coeficiente MÁS POSITIVO en la fila de Z
                let maxVal = [0, 0];
                for (let col = 1; col < numCols - 1; col++) {
                    const cellVal = zRow[col];
                    if (SimplexSolver.compare(cellVal, maxVal) > 0) {
                        maxVal = cellVal;
                        pivotCol = col;
                    }
                }
            }

            // Si no hay variables elegibles, llegamos al óptimo
            if (pivotCol === -1) {
                solved = true;
                break;
            }

            // B. Buscar Fila Pivote (Variable de Salida)
            let pivotRow = -1;
            let minRatio = Infinity;
            
            for (let row = 1; row < numRows; row++) {
                const colPivotValue = currentMatrix[row][pivotCol];
                const rhsValue = currentMatrix[row][numCols - 1];
                
                // Solo consideramos valores de columna pivote estrictamente positivos
                if (colPivotValue[1] > 1e-9) {
                    const ratio = rhsValue[1] / colPivotValue[1];
                    if (ratio < minRatio) {
                        minRatio = ratio;
                        pivotRow = row;
                    }
                }
            }

            // Si no hay fila pivote válida, el problema es no acotado
            if (pivotRow === -1) {
                this.steps.push({
                    stepIndex: stepIndex,
                    title: `Iteración ${iteration} (No Acotado)`,
                    badge: "Error",
                    type: "unbounded",
                    matrix: this.cloneMatrix(currentMatrix),
                    headers: [...this.headers],
                    baseVars: [...currentBaseVars],
                    pivotCol: pivotCol,
                    pivotRow: -1,
                    rowOperations: [],
                    explanation: `
                        <h4>Error: Solución No Acotada</h4>
                        <p>Al intentar calcular los cocientes de factibilidad, todos los elementos de la columna pivote (<strong>${this.headers[pivotCol]}</strong>) son menores o iguales a cero.</p>
                        <p>Esto indica que la región factible está abierta indefinidamente en la dirección de optimización, por lo que el costo/beneficio Z es infinito.</p>
                    `
                });
                return;
            }

            const pivotVal = currentMatrix[pivotRow][pivotCol];
            const enteringVar = this.headers[pivotCol];
            const leavingVar = currentBaseVars[pivotRow - 1];

            // C. Registrar Paso Antes de Operar (con pivotes resaltados)
            let explanationText = `
                <h4>Iteración ${iteration}: Determinación de Pivotes</h4>
                <ul>
                    <li><strong>Variable de entrada:</strong> Entra <strong>${enteringVar}</strong> a la base por ser el coeficiente ${this.type === "max" ? "más negativo" : "más positivo"} en la fila Z ($${SimplexSolver.formatCell(zRow[pivotCol])}$).</li>
                    <li><strong>Variable de salida:</strong> Sale <strong>${leavingVar}</strong> por tener el menor cociente positivo al dividir la Solución entre la columna pivote:
                        <ul>
            `;
            
            for (let r = 1; r < numRows; r++) {
                const val = currentMatrix[r][pivotCol];
                const sol = currentMatrix[r][numCols - 1];
                if (val[1] > 1e-9) {
                    explanationText += `<li>Fila ${currentBaseVars[r-1]}: $${SimplexSolver.formatFloat(sol[1])} / ${SimplexSolver.formatFloat(val[1])} = ${SimplexSolver.formatFloat(sol[1] / val[1])}$ ${r === pivotRow ? "← (Mínimo)" : ""}</li>`;
                }
            }
            
            explanationText += `
                        </ul>
                    </li>
                    <li><strong>Elemento Pivote:</strong> El valor en la intersección es <strong>${SimplexSolver.formatFloat(pivotVal[1])}</strong>.</li>
                </ul>
            `;

            this.steps.push({
                stepIndex: stepIndex,
                title: `Iteración ${iteration}`,
                badge: `Iteración ${iteration}`,
                type: "iteration",
                matrix: this.cloneMatrix(currentMatrix),
                headers: [...this.headers],
                baseVars: [...currentBaseVars],
                pivotCol: pivotCol,
                pivotRow: pivotRow,
                rowOperations: [],
                explanation: explanationText
            });

            // D. Operación de Pivoteo (Gauss-Jordan) para crear la matriz de la siguiente iteración
            let nextMatrix = Array(numRows).fill(null).map(() => Array(numCols).fill(null).map(() => [0, 0]));
            let nextBaseVars = [...currentBaseVars];
            nextBaseVars[pivotRow - 1] = enteringVar; // Reemplazar en la base
            
            let rowOps = [];
            
            // 1. Dividir la fila pivote para hacer el pivote 1
            const pivotScalar = pivotVal[1];
            for (let col = 1; col < numCols; col++) {
                nextMatrix[pivotRow][col] = SimplexSolver.div(currentMatrix[pivotRow][col], pivotScalar);
            }
            rowOps.push(`Fila ${enteringVar} = (Fila ${leavingVar}) / ${SimplexSolver.formatFloat(pivotScalar)}`);

            // 2. Hacer cero la columna pivote en las demás filas
            for (let row = 0; row < numRows; row++) {
                if (row === pivotRow) continue;
                
                const factor = currentMatrix[row][pivotCol]; // [M, Constante]
                const factorStr = SimplexSolver.formatCell(factor);
                const targetRowName = row === 0 ? "Z" : currentBaseVars[row - 1];
                
                for (let col = 1; col < numCols; col++) {
                    const rowPivotValue = nextMatrix[pivotRow][col];
                    
                    // Multiplicamos factor * rowPivotValue
                    // Dado que rowPivotValue no tiene componente M (ya que proviene de restricciones reales divididas por constantes):
                    const termToSubtract = [factor[0] * rowPivotValue[1], factor[1] * rowPivotValue[1]];
                    
                    nextMatrix[row][col] = SimplexSolver.sub(currentMatrix[row][col], termToSubtract);
                }
                
                rowOps.push(`Fila ${targetRowName} = Fila ${targetRowName} - (${factorStr}) × (Fila ${enteringVar})`);
            }

            // Almacenar las operaciones en el paso previo para que el usuario sepa qué operaciones llevaron al siguiente paso
            this.steps[this.steps.length - 1].rowOperations = rowOps;

            currentMatrix = nextMatrix;
            currentBaseVars = nextBaseVars;
            iteration++;
        }

        // 4. Agregar Paso Final (Solución Óptima)
        if (solved) {
            // Extraer valores finales de variables
            let values = {};
            this.headers.slice(1, this.headers.length - 1).forEach(h => {
                values[h] = 0;
            });
            
            currentBaseVars.forEach((v, index) => {
                const solValue = currentMatrix[index + 1][numCols - 1][1];
                values[v] = solValue;
            });
            
            const optimalZ = currentMatrix[0][numCols - 1][1];
            
            // Build a clean explanation (the banner is rendered by the UI)
            let resultsHtml = `Solución óptima alcanzada. Z = ${SimplexSolver.formatFloat(optimalZ)}`;

            this.steps.push({
                stepIndex: this.steps.length,
                title: "Solución Óptima",
                badge: "Óptimo",
                type: "final",
                matrix: this.cloneMatrix(currentMatrix),
                headers: [...this.headers],
                baseVars: [...currentBaseVars],
                pivotCol: -1,
                pivotRow: -1,
                rowOperations: [],
                explanation: resultsHtml
            });
        }
    }

    cloneMatrix(matrix) {
        return matrix.map(row => row.map(cell => [...cell]));
    }
}
