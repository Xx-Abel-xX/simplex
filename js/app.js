document.addEventListener("DOMContentLoaded", () => {
    let objectiveValues = [""];
    let constraintId = 1;
    let constraints = [createConstraintState(1)];
    let solver = null;
    let chart = null;
    let model = null;
    let flowSteps = [];
    let currentFlowIndex = 0;

    const viewInput = document.getElementById("view-input");
    const viewSolution = document.getElementById("view-solution");
    const form = document.getElementById("simplex-form");
    const objectiveType = document.getElementById("objective-type");
    const objectiveTerms = document.getElementById("objective-terms");
    const constraintsList = document.getElementById("constraints-list");
    const nonNegativity = document.getElementById("non-negativity");
    const btnSolve = document.getElementById("btn-solve");
    const formFeedback = document.getElementById("form-feedback");

    const btnEdit = document.getElementById("btn-edit");
    const btnNewProblem = document.getElementById("btn-new-problem");
    const standardizationPanel = document.getElementById("standardization-panel");
    const flowKicker = document.getElementById("flow-kicker");
    const flowTitle = document.getElementById("flow-title");
    const tableWrap = document.getElementById("table-wrap");
    const calculationPane = document.getElementById("calculation-pane");
    const chartAside = document.getElementById("chart-aside");
    const chartNote = document.getElementById("chart-note");
    const flowPosition = document.getElementById("flow-position");
    const btnPrev = document.getElementById("btn-prev");
    const btnNext = document.getElementById("btn-next");
    const SUBSCRIPT_DIGITS = {
        "0": "\u2080",
        "1": "\u2081",
        "2": "\u2082",
        "3": "\u2083",
        "4": "\u2084",
        "5": "\u2085",
        "6": "\u2086",
        "7": "\u2087",
        "8": "\u2088",
        "9": "\u2089"
    };

    renderInput();

    objectiveTerms.addEventListener("input", (event) => {
        const input = event.target.closest(".obj-coeff");
        if (!input) return;

        const index = Number(input.dataset.index);
        objectiveValues[index] = input.value;
        normalizeObjectiveSlots();
        syncConstraintVariableCount();
        renderInput({ focus: { type: "objective", index } });
    });

    objectiveType.addEventListener("change", validateForm);

    constraintsList.addEventListener("input", (event) => {
        const coeffInput = event.target.closest(".constraint-coeff");
        const rhsInput = event.target.closest(".rhs-input");

        if (coeffInput) {
            const row = findConstraint(coeffInput.dataset.id);
            row.coeffs[Number(coeffInput.dataset.index)] = coeffInput.value;
            normalizeConstraints();
            renderInput({ focus: { type: "constraint", id: row.id, index: Number(coeffInput.dataset.index) } });
            return;
        }

        if (rhsInput) {
            const row = findConstraint(rhsInput.dataset.id);
            row.rhs = rhsInput.value;
            normalizeConstraints();
            renderInput({ focus: { type: "rhs", id: row.id } });
        }
    });

    constraintsList.addEventListener("change", (event) => {
        const select = event.target.closest(".sign-select");
        if (!select) return;

        const row = findConstraint(select.dataset.id);
        row.sign = select.value;
        renderInput();
    });

    constraintsList.addEventListener("click", (event) => {
        const button = event.target.closest(".remove-constraint");
        if (!button) return;

        const id = Number(button.dataset.id);
        if (constraints.length === 1) {
            constraints[0] = createConstraintState(id);
        } else {
            constraints = constraints.filter((row) => row.id !== id);
        }

        normalizeConstraints();
        renderInput();
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();

        const collected = collectModel();
        if (!collected.ok) {
            setFeedback(collected.error, true);
            paintValidation(collected);
            return;
        }

        model = collected.model;

        try {
            solver = new SimplexSolver(model.type, model.objCoeffs, model.constraints);
            solver.solve();
        } catch (error) {
            setFeedback("El modelo no se pudo armar. Revisa los coeficientes.", true);
            return;
        }

        buildFlow();
        setupChart();
        currentFlowIndex = 0;
        renderFlow();
        transitionTo(viewSolution);
    });

    btnEdit.addEventListener("click", () => {
        transitionTo(viewInput);
    });

    btnNewProblem.addEventListener("click", () => {
        resetAll();
        transitionTo(viewInput);
    });

    btnPrev.addEventListener("click", () => {
        if (currentFlowIndex <= 0) return;
        currentFlowIndex--;
        renderFlow();
    });

    btnNext.addEventListener("click", () => {
        if (currentFlowIndex >= flowSteps.length - 1) return;
        currentFlowIndex++;
        renderFlow();
    });

    function createConstraintState(id = constraintId) {
        return {
            id,
            coeffs: Array(activeVariableCount()).fill(""),
            sign: "<=",
            rhs: ""
        };
    }

    function renderInput(options = {}) {
        renderObjective(options.focus);
        syncConstraintVariableCount();
        renderConstraints(options.focus);
        renderNonNegativity();
        validateForm();
    }

    function renderObjective(focus) {
        const lastNonEmpty = lastNonEmptyObjectiveIndex();

        objectiveTerms.innerHTML = objectiveValues.map((value, index) => {
            const isGhost = index > 0 && index > lastNonEmpty && index === objectiveValues.length - 1;
            const isFilled = value.trim() !== "" && isNumeric(value);
            const isInvalid = value.trim() !== "" && !isNumeric(value);
            const plus = index === 0 ? "" : '<span class="plus-token">+</span>';

            return `
                ${plus}
                <span class="coefficient-term ${isGhost ? "is-ghost" : ""} ${isFilled ? "is-filled" : ""} ${isInvalid ? "is-invalid" : ""}">
                    <input class="coefficient-input obj-coeff" data-index="${index}" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${escapeAttribute(value)}" aria-label="Coeficiente de ${decisionVariable(index + 1)}">
                    <span class="var-label">${decisionVariable(index + 1)}</span>
                </span>
            `;
        }).join("");

        restoreFocus(focus);
    }

    function renderConstraints(focus) {
        constraintsList.innerHTML = constraints.map((row) => {
            const isEmpty = !rowHasAnyInput(row);
            const terms = row.coeffs.map((value, index) => {
                const isFilled = value.trim() !== "" && isNumeric(value);
                const isInvalid = value.trim() !== "" && !isNumeric(value);
                const plus = index === 0 ? "" : '<span class="plus-token">+</span>';

                return `
                    ${plus}
                    <span class="coefficient-term ${isFilled ? "is-filled" : ""} ${isInvalid ? "is-invalid" : ""}">
                        <input class="coefficient-input constraint-coeff" data-id="${row.id}" data-index="${index}" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${escapeAttribute(value)}" aria-label="Coeficiente R${row.id} ${decisionVariable(index + 1)}">
                        <span class="var-label">${decisionVariable(index + 1)}</span>
                    </span>
                `;
            }).join("");

            return `
                <div class="constraint-row ${isEmpty ? "is-empty" : ""}" data-id="${row.id}">
                    <div class="constraint-terms">${terms}</div>
                    <select class="sign-select" data-id="${row.id}" aria-label="Signo R${row.id}">
                        <option value="&lt;=" ${row.sign === "<=" ? "selected" : ""}>&le;</option>
                        <option value="&gt;=" ${row.sign === ">=" ? "selected" : ""}>&ge;</option>
                        <option value="=" ${row.sign === "=" ? "selected" : ""}>=</option>
                    </select>
                    <input class="rhs-input ${row.rhs.trim() !== "" && !isNumeric(row.rhs) ? "is-invalid" : ""}" data-id="${row.id}" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${escapeAttribute(row.rhs)}" aria-label="Resultado R${row.id}">
                    <button class="remove-constraint" data-id="${row.id}" type="button" aria-label="Eliminar restriccion">x</button>
                </div>
            `;
        }).join("");

        restoreFocus(focus);
    }

    function renderNonNegativity() {
        const count = activeVariableCount();
        const vars = Array.from({ length: count }, (_, index) => decisionVariable(index + 1)).join(", ");
        nonNegativity.textContent = `${vars} \u2265 0`;
    }

    function restoreFocus(focus) {
        if (!focus) return;

        window.requestAnimationFrame(() => {
            let selector = "";

            if (focus.type === "objective") {
                selector = `.obj-coeff[data-index="${focus.index}"]`;
            } else if (focus.type === "constraint") {
                selector = `.constraint-coeff[data-id="${focus.id}"][data-index="${focus.index}"]`;
            } else if (focus.type === "rhs") {
                selector = `.rhs-input[data-id="${focus.id}"]`;
            }

            const input = selector ? document.querySelector(selector) : null;
            if (!input) return;
            input.focus();
            const length = input.value.length;
            input.setSelectionRange(length, length);
        });
    }

    function normalizeObjectiveSlots() {
        while (objectiveValues.length > 1 && objectiveValues[objectiveValues.length - 1].trim() === "" && objectiveValues[objectiveValues.length - 2].trim() === "") {
            objectiveValues.pop();
        }

        const lastValue = objectiveValues[objectiveValues.length - 1].trim();
        if (isNumeric(lastValue)) {
            objectiveValues.push("");
        }

        if (objectiveValues.length === 0) {
            objectiveValues = [""];
        }
    }

    function syncConstraintVariableCount() {
        const count = activeVariableCount();

        constraints.forEach((row) => {
            while (row.coeffs.length < count) row.coeffs.push("");
            if (row.coeffs.length > count) row.coeffs = row.coeffs.slice(0, count);
        });
    }

    function normalizeConstraints() {
        syncConstraintVariableCount();

        while (constraints.length > 1 && !rowHasAnyInput(constraints[constraints.length - 1]) && !rowHasAnyInput(constraints[constraints.length - 2])) {
            constraints.pop();
        }

        if (rowHasAnyInput(constraints[constraints.length - 1])) {
            constraintId++;
            constraints.push(createConstraintState(constraintId));
        }
    }

    function activeVariableCount() {
        return Math.max(1, lastNonEmptyObjectiveIndex() + 1);
    }

    function lastNonEmptyObjectiveIndex() {
        for (let index = objectiveValues.length - 1; index >= 0; index--) {
            if (objectiveValues[index].trim() !== "") return index;
        }
        return 0;
    }

    function findConstraint(id) {
        return constraints.find((row) => row.id === Number(id));
    }

    function rowHasAnyInput(row) {
        return row.rhs.trim() !== "" || row.coeffs.some((value) => value.trim() !== "");
    }

    function validateForm() {
        const collected = collectModel();
        btnSolve.disabled = !collected.ok;

        if (collected.ok || collected.empty) {
            setFeedback("", false);
        } else {
            setFeedback(collected.error, true);
        }

        paintValidation(collected);
    }

    function collectModel(options = {}) {
        const quiet = Boolean(options.quiet);
        const varCount = activeVariableCount();
        const activeObjective = objectiveValues.slice(0, varCount);
        const objectiveInvalidIndex = activeObjective.findIndex((value) => value.trim() !== "" && !isNumeric(value));

        if (objectiveInvalidIndex !== -1) {
            return validationError(`Z tiene un coeficiente raro en ${decisionVariable(objectiveInvalidIndex + 1)}.`, "objective", objectiveInvalidIndex, quiet);
        }

        const objCoeffs = activeObjective.map((value) => parseNumber(value));
        const objectiveHasValue = activeObjective.some((value) => value.trim() !== "");

        if (!objectiveHasValue) {
            return { ok: false, empty: true };
        }

        if (!objCoeffs.some((value) => Math.abs(value) > 1e-9)) {
            return validationError("Z necesita al menos un coeficiente distinto de cero.", "objective", 0, quiet);
        }

        const activeRows = constraints.filter(rowHasAnyInput);
        if (activeRows.length === 0) {
            return validationError("Agrega al menos una restriccion.", "constraint", null, quiet);
        }

        const parsedConstraints = [];

        for (const row of activeRows) {
            const invalidCoeffIndex = row.coeffs.findIndex((value) => value.trim() !== "" && !isNumeric(value));
            if (invalidCoeffIndex !== -1) {
                return validationError(`R${row.id} tiene un coeficiente raro en ${decisionVariable(invalidCoeffIndex + 1)}.`, "constraint", { id: row.id, index: invalidCoeffIndex }, quiet);
            }

            if (row.rhs.trim() === "" || !isNumeric(row.rhs)) {
                return validationError(`R${row.id} necesita un valor al lado derecho.`, "rhs", row.id, quiet);
            }

            let coeffs = row.coeffs.map((value) => parseNumber(value));
            let sign = row.sign;
            let rhs = parseNumber(row.rhs);

            if (!coeffs.some((value) => Math.abs(value) > 1e-9)) {
                return validationError(`R${row.id} necesita al menos una variable.`, "constraint", { id: row.id, index: 0 }, quiet);
            }

            if (rhs < 0) {
                rhs *= -1;
                sign = flipSign(sign);
                coeffs = coeffs.map((value) => -value);
            }

            parsedConstraints.push({ coeffs, sign, rhs, sourceId: row.id });
        }

        return {
            ok: true,
            model: {
                type: objectiveType.value,
                objCoeffs,
                constraints: parsedConstraints.map(({ coeffs, sign, rhs }) => ({ coeffs, sign, rhs })),
                variables: varCount,
                rawRows: getRawModelRows(activeRows, objCoeffs)
            }
        };
    }

    function validationError(error, area, target, quiet) {
        return { ok: false, error: quiet ? "" : error, area, target };
    }

    function paintValidation(collected) {
        document.querySelectorAll(".is-target-error").forEach((element) => element.classList.remove("is-target-error"));

        if (!collected || collected.ok || collected.empty || !collected.area) return;

        if (collected.area === "objective") {
            const term = document.querySelector(`.obj-coeff[data-index="${collected.target}"]`)?.closest(".coefficient-term");
            term?.classList.add("is-invalid", "is-target-error");
        }

        if (collected.area === "constraint" && collected.target) {
            const term = document.querySelector(`.constraint-coeff[data-id="${collected.target.id}"][data-index="${collected.target.index}"]`)?.closest(".coefficient-term");
            term?.classList.add("is-invalid", "is-target-error");
        }

        if (collected.area === "rhs") {
            const input = document.querySelector(`.rhs-input[data-id="${collected.target}"]`);
            input?.classList.add("is-invalid", "is-target-error");
        }
    }

    function setFeedback(message, isError) {
        formFeedback.textContent = message || "";
        formFeedback.classList.toggle("has-error", Boolean(isError && message));
    }

    function buildFlow() {
        flowSteps = [
            { kind: "raw", label: "Modelo" },
            { kind: "standard", label: "Estandarizar" }
        ];
        let iteration = 0;

        solver.steps.forEach((step, index) => {
            if (step.type === "pre-initial") {
                flowSteps.push({ kind: "preinitial", solverIndex: index, label: "Pre-inicial" });
            } else if (step.type === "preparation") {
                flowSteps.push({ kind: "prepare", solverIndex: index, label: "Preparar Z" });
            } else if (step.type === "iteration") {
                iteration++;
                flowSteps.push({ kind: "enter", solverIndex: index, iteration, label: `Iteracion ${iteration}` });
                flowSteps.push({ kind: "leave", solverIndex: index, iteration, label: `Iteracion ${iteration}` });
                flowSteps.push({ kind: "pivot", solverIndex: index, iteration, label: `Iteracion ${iteration}` });
                if ((step.rowOperations || []).length > 0) {
                    flowSteps.push({ kind: "operate", solverIndex: index, iteration, label: `Iteracion ${iteration}` });
                }
            } else if (step.type === "unbounded") {
                flowSteps.push({ kind: "unbounded", solverIndex: index, label: "Revision" });
            } else if (step.type === "final") {
                flowSteps.push({ kind: "final", solverIndex: index, label: "Resultado" });
            }
        });
    }

    function setupChart() {
        if (model.variables !== 2) {
            chart = null;
            chartAside.classList.add("is-hidden");
            return;
        }

        chartAside.classList.remove("is-hidden");
        chart = new FeasibleRegionChart("feasible-region-svg");
        chart.setModel(model.type, model.objCoeffs, model.constraints);
    }

    function renderFlow() {
        const flow = flowSteps[currentFlowIndex];
        if (!flow) return;

        const solverStep = flow.solverIndex !== undefined ? solver.steps[flow.solverIndex] : null;
        const hideChart = model.variables !== 2 || flow.kind === "raw" || flow.kind === "standard";

        chartAside.classList.toggle("is-hidden", hideChart);
        document.querySelector(".solver-shell")?.classList.toggle("no-chart", hideChart);

        const showEquations = ["raw", "standard"].includes(flow.kind);

        standardizationPanel.className = "standardization-panel";
        standardizationPanel.classList.toggle("is-hidden", !showEquations);
        standardizationPanel.classList.toggle("mode-raw", flow.kind === "raw");
        standardizationPanel.classList.toggle("mode-compare", flow.kind === "standard");
        standardizationPanel.innerHTML = showEquations ? renderStandardizationRows(flow.kind) : "";

        tableWrap.classList.toggle("is-empty", showEquations);
        tableWrap.innerHTML = "";
        calculationPane.innerHTML = "";

        if (flow.kind === "raw") {
            flowKicker.textContent = "Modelo ingresado";
            flowTitle.textContent = "Asi empieza";
            flowPosition.textContent = "Modelo";
            updateChart(null);
        } else if (flow.kind === "standard") {
            flowKicker.textContent = "Antes de la tabla";
            flowTitle.textContent = "Estandarizacion";
            flowPosition.textContent = "Inicio";
            updateChart(null);
        } else if (flow.kind === "preinitial") {
            flowKicker.textContent = "Tabla base";
            flowTitle.textContent = "Pre-inicial";
            tableWrap.innerHTML = renderSimplexTable(solverStep, "none");
            flowPosition.textContent = "Tabla";
            updateChart(flow.solverIndex);
        } else if (flow.kind === "prepare") {
            flowKicker.textContent = "Variables artificiales";
            flowTitle.textContent = "Preparar fila Z";
            tableWrap.innerHTML = renderSimplexTable(solverStep, "none");
            calculationPane.innerHTML = renderOperations(solverStep);
            flowPosition.textContent = "Z";
            updateChart(flow.solverIndex);
        } else if (flow.kind === "enter") {
            flowKicker.textContent = flow.label;
            flowTitle.textContent = "Elegir columna";
            tableWrap.innerHTML = renderSimplexTable(solverStep, "enter");
            calculationPane.innerHTML = renderEntering(solverStep);
            flowPosition.textContent = "Columna";
            updateChart(flow.solverIndex);
        } else if (flow.kind === "leave") {
            flowKicker.textContent = flow.label;
            flowTitle.textContent = "Elegir fila";
            tableWrap.innerHTML = renderSimplexTable(solverStep, "leave");
            calculationPane.innerHTML = renderLeaving(solverStep);
            flowPosition.textContent = "Fila";
            updateChart(flow.solverIndex);
        } else if (flow.kind === "pivot") {
            flowKicker.textContent = flow.label;
            flowTitle.textContent = "Elemento pivote";
            tableWrap.innerHTML = renderSimplexTable(solverStep, "pivot");
            calculationPane.innerHTML = renderPivot(solverStep);
            flowPosition.textContent = "Pivote";
            updateChart(flow.solverIndex);
        } else if (flow.kind === "operate") {
            flowKicker.textContent = flow.label;
            flowTitle.textContent = "Recalcular tabla";
            tableWrap.innerHTML = renderSimplexTable(solverStep, "operate");
            calculationPane.innerHTML = renderOperations(solverStep);
            flowPosition.textContent = "Calculo";
            updateChart(flow.solverIndex);
        } else if (flow.kind === "unbounded") {
            flowKicker.textContent = "Revision";
            flowTitle.textContent = "No acotado";
            tableWrap.innerHTML = renderSimplexTable(solverStep, "enter");
            calculationPane.innerHTML = '<div class="calc-line"><span>Estado</span>No existe fila pivote valida.</div>';
            flowPosition.textContent = "Revision";
            updateChart(flow.solverIndex);
        } else if (flow.kind === "final") {
            flowKicker.textContent = "Fin del proceso";
            flowTitle.textContent = "Solucion optima";
            tableWrap.innerHTML = renderSimplexTable(solverStep, "none");
            calculationPane.innerHTML = renderResult(solverStep);
            flowPosition.textContent = "Final";
            updateChart(flow.solverIndex);
        }

        restartElementAnimation(flowKicker, "is-revealing");
        restartElementAnimation(flowTitle, "is-revealing");
        if (!showEquations) restartElementAnimation(tableWrap, "is-revealing");

        btnPrev.disabled = currentFlowIndex === 0;
        btnNext.disabled = currentFlowIndex === flowSteps.length - 1;
        window.scrollTo(0, 0);
    }

    function renderStandardizationRows(mode) {
        const rows = getStandardizationRows();
        const compact = !["raw", "standard"].includes(mode);
        const visibleRows = compact ? rows.slice(0, Math.min(rows.length, 3)) : rows;

        return visibleRows.map((row, index) => `
            <div class="standard-row" style="animation-delay:${index * 70}ms">
                <div class="equation-pill equation-from">${escapeHtml(row.from)}</div>
                ${mode === "raw" ? "" : `
                    <div class="arrow">></div>
                    <div class="equation-pill equation-to" style="animation-delay:${180 + index * 90}ms">${escapeHtml(row.to)}</div>
                `}
            </div>
        `).join("");
    }

    function getStandardizationRows() {
        const rows = [];
        const artificialNames = [];
        let slack = 1;
        let artificial = 1;

        const constraintRows = model.constraints.map((constraint, index) => {
            const from = `R${index + 1}: ${formatConstraint(constraint)}`;
            let to = "";

            if (constraint.sign === "<=") {
                to = `${formatLinear(constraint.coeffs)} + ${auxiliaryVariable("s", slack)} = ${formatNumber(constraint.rhs)}`;
                slack++;
            } else if (constraint.sign === ">=") {
                const artificialName = auxiliaryVariable("a", artificial);
                artificialNames.push(artificialName);
                to = `${formatLinear(constraint.coeffs)} - ${auxiliaryVariable("s", slack)} + ${artificialName} = ${formatNumber(constraint.rhs)}`;
                slack++;
                artificial++;
            } else {
                const artificialName = auxiliaryVariable("a", artificial);
                artificialNames.push(artificialName);
                to = `${formatLinear(constraint.coeffs)} + ${artificialName} = ${formatNumber(constraint.rhs)}`;
                artificial++;
            }

            return { from, to };
        });

        rows.push({
            from: model.rawRows?.[0] || `${model.type === "max" ? "Max" : "Min"} Z = ${formatLinear(model.objCoeffs)}`,
            to: formatObjectiveStandard(artificialNames)
        });

        rows.push(...constraintRows.map((row, index) => ({
            ...row,
            from: model.rawRows?.[index + 1] || row.from
        })));
        rows.push({
            from: `No negatividad`,
            to: `${Array.from({ length: model.variables }, (_, index) => decisionVariable(index + 1)).join(", ")} \u2265 0`
        });

        return rows;
    }

    function getRawModelRows(activeRows, objCoeffs) {
        const rows = [
            `${objectiveType.value === "max" ? "Max" : "Min"} Z = ${formatLinear(objCoeffs)}`
        ];

        activeRows.forEach((row, index) => {
            const coeffs = row.coeffs.map((value) => parseNumber(value));
            const rhs = row.rhs.trim() === "" ? 0 : parseNumber(row.rhs);
            rows.push(`R${index + 1}: ${formatLinear(coeffs)} ${displaySign(row.sign)} ${formatNumber(rhs)}`);
        });

        rows.push(`No negatividad`);
        return rows;
    }

    function formatObjectiveStandard(artificialNames) {
        const parts = ["Z"];

        model.objCoeffs.forEach((coefficient, index) => {
            addSignedPart(parts, -coefficient, decisionVariable(index + 1));
        });

        artificialNames.forEach((name) => {
            parts.push(model.type === "max" ? `+ M${name}` : `- M${name}`);
        });

        return `${parts.join(" ")} = 0`;
    }

    function addSignedPart(parts, coefficient, label) {
        if (Math.abs(coefficient) < 1e-9) return;

        const sign = coefficient < 0 ? "-" : "+";
        const abs = Math.abs(coefficient);
        const value = Math.abs(abs - 1) < 1e-9 ? label : `${formatNumber(abs)}${label}`;
        parts.push(`${sign} ${value}`);
    }

    function renderSimplexTable(step, mode) {
        const showRatio = step.type === "iteration" && step.pivotCol !== -1 && mode !== "enter";
        const headers = step.headers.map((header, index) => {
            const cls = shouldHighlightEnter(mode) && index === step.pivotCol ? " class=\"enter-col\"" : "";
            return `<th${cls}>${escapeHtml(displayIdentifier(header))}</th>`;
        }).join("");

        const body = step.matrix.map((row, rowIndex) => {
            const rowClasses = [
                rowIndex === 0 ? "z-row" : "",
                shouldHighlightLeave(mode) && rowIndex === step.pivotRow ? "leave-row" : ""
            ].filter(Boolean).join(" ");

            const base = rowIndex === 0 ? "Z" : displayIdentifier(step.baseVars[rowIndex - 1]);
            const cells = [`<td class="basic-var">${escapeHtml(base)}</td>`];

            for (let colIndex = 1; colIndex < step.headers.length; colIndex++) {
                const cellClasses = [
                    shouldHighlightEnter(mode) && colIndex === step.pivotCol ? "enter-col" : "",
                    shouldHighlightLeave(mode) && rowIndex === step.pivotRow ? "leave-row" : "",
                    shouldHighlightPivot(mode) && rowIndex === step.pivotRow && colIndex === step.pivotCol ? "pivot-cell" : ""
                ].filter(Boolean).join(" ");
                const classAttr = cellClasses ? ` class="${cellClasses}"` : "";
                cells.push(`<td${classAttr}>${escapeHtml(SimplexSolver.formatCell(row[colIndex]))}</td>`);
            }

            if (showRatio) {
                cells.push(renderRatioCell(step, rowIndex));
            }

            return `<tr class="${rowClasses}">${cells.join("")}</tr>`;
        }).join("");

        return `
            <table class="simplex-table">
                <thead><tr>${headers}${showRatio ? "<th>theta</th>" : ""}</tr></thead>
                <tbody>${body}</tbody>
            </table>
        `;
    }

    function renderRatioCell(step, rowIndex) {
        if (rowIndex === 0) return "<td></td>";

        const rhs = step.matrix[rowIndex][step.headers.length - 1][1];
        const pivotValue = step.matrix[rowIndex][step.pivotCol][1];

        if (pivotValue <= 1e-9) {
            return '<td class="ratio-cell">-</td>';
        }

        const ratio = rhs / pivotValue;
        const classes = rowIndex === step.pivotRow ? "ratio-cell ratio-min" : "ratio-cell";
        return `<td class="${classes}">${escapeHtml(formatNumber(ratio))}</td>`;
    }

    function shouldHighlightEnter(mode) {
        return ["enter", "leave", "pivot", "operate"].includes(mode);
    }

    function shouldHighlightLeave(mode) {
        return ["leave", "pivot", "operate"].includes(mode);
    }

    function shouldHighlightPivot(mode) {
        return ["pivot", "operate"].includes(mode);
    }

    function renderEntering(step) {
        const variable = displayIdentifier(step.headers[step.pivotCol]);
        const value = SimplexSolver.formatCell(step.matrix[0][step.pivotCol]);
        const rule = model.type === "max" ? "mas negativo en Z" : "mas positivo en Z";
        return `<div class="calc-line"><span>Entra</span>${escapeHtml(variable)} por ser el ${escapeHtml(rule)}: ${escapeHtml(value)}</div>`;
    }

    function renderLeaving(step) {
        const variable = displayIdentifier(step.baseVars[step.pivotRow - 1]);
        return `
            <div class="calc-line"><span>Sale</span>${escapeHtml(variable)} por el menor cociente positivo.</div>
            ${renderRatioDetails(step)}
        `;
    }

    function renderRatioDetails(step) {
        const rows = [];
        for (let row = 1; row < step.matrix.length; row++) {
            const pivotValue = step.matrix[row][step.pivotCol][1];
            const rhs = step.matrix[row][step.headers.length - 1][1];
            if (pivotValue <= 1e-9) continue;
            const ratio = rhs / pivotValue;
            rows.push(`<div class="calc-line"><span>${escapeHtml(displayIdentifier(step.baseVars[row - 1]))}</span>${formatNumber(rhs)} / ${formatNumber(pivotValue)} = ${formatNumber(ratio)}</div>`);
        }
        return rows.join("");
    }

    function renderPivot(step) {
        const entering = displayIdentifier(step.headers[step.pivotCol]);
        const leaving = displayIdentifier(step.baseVars[step.pivotRow - 1]);
        const pivot = step.matrix[step.pivotRow][step.pivotCol][1];
        return `<div class="calc-line"><span>Pivote</span>${escapeHtml(leaving)} con ${escapeHtml(entering)}: ${escapeHtml(formatNumber(pivot))}</div>`;
    }

    function renderOperations(step) {
        return (step.rowOperations || []).map((operation, index) => {
            return `<div class="calc-line" style="animation-delay:${index * 70}ms"><span>Fila</span>${escapeHtml(cleanOperation(operation))}</div>`;
        }).join("");
    }

    function renderResult(step) {
        const values = extractDecisionValues(step);
        const zValue = SimplexSolver.formatCell(step.matrix[0][step.headers.length - 1]);
        const boxes = [
            `<div class="result-box"><span>Z</span><strong>${escapeHtml(zValue)}</strong></div>`,
            ...values.map((value, index) => `<div class="result-box"><span>${decisionVariable(index + 1)}</span><strong>${escapeHtml(formatNumber(value))}</strong></div>`)
        ].join("");

        return `<div class="result-grid">${boxes}</div>`;
    }

    function extractDecisionValues(step) {
        const values = Array(model.variables).fill(0);
        const solutionColumn = step.headers.length - 1;

        step.baseVars.forEach((variable, index) => {
            const match = variable.match(/^x(\d+)$/);
            if (!match) return;
            const varIndex = Number(match[1]) - 1;
            if (varIndex >= 0 && varIndex < values.length) {
                values[varIndex] = step.matrix[index + 1][solutionColumn][1];
            }
        });

        return values;
    }

    function updateChart(solverIndex) {
        if (!chart) return;

        if (solverIndex === null || solverIndex === undefined) {
            chart.setPath([]);
            chart.setActivePoint(0, 0);
            chartNote.textContent = "Vertice actual: (0, 0)";
            return;
        }

        const step = solver.steps[solverIndex];
        const point = stepToPoint(step);
        chart.setPath(pathThrough(solverIndex));
        chart.setActivePoint(point.x, point.y);
        chartNote.textContent = `Vertice actual: (${formatNumber(point.x)}, ${formatNumber(point.y)})`;
    }

    function pathThrough(stepIndex) {
        const points = [];

        for (let index = 0; index <= stepIndex; index++) {
            const point = stepToPoint(solver.steps[index]);
            const last = points[points.length - 1];
            if (!last || Math.abs(last.x - point.x) > 1e-9 || Math.abs(last.y - point.y) > 1e-9) {
                points.push(point);
            }
        }

        return points;
    }

    function stepToPoint(step) {
        const solutionColumn = step.headers.length - 1;
        let x = 0;
        let y = 0;
        const xIndex = step.baseVars.indexOf("x1");
        const yIndex = step.baseVars.indexOf("x2");
        if (xIndex !== -1) x = step.matrix[xIndex + 1][solutionColumn][1];
        if (yIndex !== -1) y = step.matrix[yIndex + 1][solutionColumn][1];
        return { x, y };
    }

    function cleanOperation(operation) {
        return displayIdentifier(String(operation)
            .replace(/×/g, "x")
            .replace(/[−–—]/g, "-"));
    }

    function resetAll() {
        objectiveValues = [""];
        constraintId = 1;
        constraints = [createConstraintState(1)];
        solver = null;
        chart = null;
        model = null;
        flowSteps = [];
        currentFlowIndex = 0;
        objectiveType.value = "max";
        renderInput();
    }

    function transitionTo(targetView) {
        const active = document.querySelector(".view.active");
        if (active === targetView) return;

        active.classList.add("leaving");
        window.setTimeout(() => {
            active.classList.remove("active", "leaving");
            targetView.classList.add("active");
            window.scrollTo(0, 0);
        }, 240);
    }

    function restartElementAnimation(element, className) {
        if (!element) return;
        element.classList.remove(className);
        void element.offsetWidth;
        element.classList.add(className);
    }

    function isNumeric(value) {
        if (typeof value !== "string") return Number.isFinite(value);
        const text = value.trim().replace(",", ".");
        if (text === "" || text === "+" || text === "-" || text === "." || text === "-.") return false;
        return Number.isFinite(Number(text));
    }

    function parseNumber(value) {
        const text = String(value || "").trim().replace(",", ".");
        return text === "" ? 0 : Number(text);
    }

    function flipSign(sign) {
        if (sign === "<=") return ">=";
        if (sign === ">=") return "<=";
        return "=";
    }

    function formatConstraint(constraint) {
        return `${formatLinear(constraint.coeffs)} ${displaySign(constraint.sign)} ${formatNumber(constraint.rhs)}`;
    }

    function formatLinear(coeffs) {
        const parts = [];

        coeffs.forEach((coefficient, index) => {
            if (Math.abs(coefficient) < 1e-9) return;
            const abs = Math.abs(coefficient);
            const label = decisionVariable(index + 1);
            const text = Math.abs(abs - 1) < 1e-9 ? label : `${formatNumber(abs)}${label}`;

            if (parts.length === 0) {
                parts.push(coefficient < 0 ? `-${text}` : text);
            } else {
                parts.push(`${coefficient < 0 ? "-" : "+"} ${text}`);
            }
        });

        return parts.length ? parts.join(" ") : "0";
    }

    function formatNumber(value) {
        const number = Number(value);
        if (!Number.isFinite(number)) return String(value);
        if (Math.abs(number - Math.round(number)) < 1e-9) return String(Math.round(number));
        return number.toFixed(3).replace(/\.?0+$/, "");
    }

    function displaySign(sign) {
        if (sign === "<=") return "\u2264";
        if (sign === ">=") return "\u2265";
        return "=";
    }

    function decisionVariable(index) {
        return `x${subscriptNumber(index)}`;
    }

    function auxiliaryVariable(prefix, index) {
        return `${prefix}${subscriptNumber(index)}`;
    }

    function subscriptNumber(value) {
        return String(value)
            .split("")
            .map((digit) => SUBSCRIPT_DIGITS[digit] || digit)
            .join("");
    }

    function displayIdentifier(value) {
        return String(value).replace(/\b([xsa])(\d+)\b/g, (_, prefix, index) => `${prefix}${subscriptNumber(index)}`);
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function escapeAttribute(value) {
        return escapeHtml(value).replace(/`/g, "&#096;");
    }
});
