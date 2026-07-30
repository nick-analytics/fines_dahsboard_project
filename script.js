(() => {
  const margin = { top: 50, right: 120, bottom: 70, left: 80 },
        width  = 800 - margin.left - margin.right,
        height = 500 - margin.top - margin.bottom;

  // Shared tooltip container
  const tooltip = d3.select("body")
    .append("div")
    .attr("id", "tooltip")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "rgba(0,0,0,0.7)")
    .style("color", "#fff")
    .style("padding", "6px 8px")
    .style("font-size", "12px")
    .style("border-radius", "4px")
    .style("opacity", 0)
    .style("transition", "opacity 0.2s ease-in-out")
    .style("white-space", "nowrap")
    .style("z-index", 10);

  // ========================================================
  // 1) SET UP SVG CONTAINERS FOR ALL THREE CHARTS
  // ========================================================
  // a) “Annual Fines from Speeding” (single line chart)
  const svgSummary = d3.select("#speeding-summary-chart");
  svgSummary.selectAll("*").remove();
  svgSummary
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom);
  const gSummary = svgSummary.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);
  gSummary.append("g").attr("class", "x-axis").attr("transform", `translate(0,${height})`);
  gSummary.append("g").attr("class", "y-axis");
  //gSummary.append("text")
    //.attr("class", "chart-title")
    //.attr("x", width / 2)
    //.attr("y", -20)
    //.attr("text-anchor", "middle")
    //.style("font-size", "16px");

  // b) “Fines per 10k by Jurisdiction” bar chart
  const svgBar = d3.select("#percapita-bar-chart");
  svgBar.selectAll("*").remove();
  svgBar
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom);
  const gBar = svgBar.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);
  gBar.append("g").attr("class", "x-axis").attr("transform", `translate(0,${height})`);
  gBar.append("g").attr("class", "y-axis");
  //gBar.append("text")
    //.attr("class", "chart-title")
    //.attr("x", width / 2)
    //.attr("y", -20)
    //.attr("text-anchor", "middle")
    //.style("font-size", "16px");

  // c) “Annual Fines by Jurisdiction” line chart
  const svgLine = d3.select("#jurisdiction-line-chart");
  svgLine.selectAll("*").remove();
  svgLine
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom);
  const gLine = svgLine.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);
  gLine.append("g").attr("class", "x-axis").attr("transform", `translate(0,${height})`);
  gLine.append("g").attr("class", "y-axis");
  //gLine.append("text")
    //.attr("class", "chart-title")
    //.attr("x", width / 2)
    //.attr("y", -20)
    //.attr("text-anchor", "middle")
    //.style("font-size", "16px");

  // ========================================================
  // 2) GLOBAL STATE + FILTER SELECTIONS
  // ========================================================
  let allData, years, methods, jurisdictions;
  let selectedYears = [], selectedMethods = [], selectedJurisdictions = [];

  // “Select All” handlers for year/jurisdiction
  function onYearSelectAll(checked) {
    selectedYears = checked ? years.slice() : [];
    renderDropdowns();
    updateCharts();
  }
  function onJurisdictionSelectAll(checked) {
    selectedJurisdictions = checked ? jurisdictions.slice() : [];
    renderDropdowns();
    updateCharts();
  }

  // Single‐checkbox handlers
  function onYearChange(e) {
    const val = +e.target.value;
    if (e.target.checked) {
      if (!selectedYears.includes(val)) selectedYears.push(val);
    } else {
      selectedYears = selectedYears.filter(y => y !== val);
    }
    renderDropdowns();
    updateCharts();
  }
  function onMethodChange(e) {
    const val = e.target.value;
    if (e.target.checked) {
      if (!selectedMethods.includes(val)) selectedMethods.push(val);
    } else {
      selectedMethods = selectedMethods.filter(m => m !== val);
    }
    updateCharts();
  }
  function onJurisdictionChange(e) {
    const val = e.target.value;
    if (e.target.checked) {
      if (!selectedJurisdictions.includes(val)) selectedJurisdictions.push(val);
    } else {
      selectedJurisdictions = selectedJurisdictions.filter(j => j !== val);
    }
    renderDropdowns();
    updateCharts();
  }

  // Renders a group of checkboxes (with optional “Select All”)
  function renderOptions(containerId, values, selected, onChange, onSelectAll) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    if (onSelectAll) {
      const allLabel = document.createElement("label");
      allLabel.style.display = "block";
      const allInput = document.createElement("input");
      allInput.type = "checkbox";
      allInput.checked = (selected.length === values.length);
      allInput.addEventListener("change", e => onSelectAll(e.target.checked));
      allLabel.appendChild(allInput);
      allLabel.appendChild(document.createTextNode(" Select All"));
      container.appendChild(allLabel);
    }

    values.forEach(val => {
      const label = document.createElement("label");
      label.style.display = "block";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = val;
      input.checked = selected.includes(val);
      input.addEventListener("change", onChange);
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + val));
      container.appendChild(label);
    });
  }

  function generateDropdownOptions(data) {
    years = Array.from(new Set(data.map(d => d.year))).sort(d3.ascending);
    methods = Array.from(new Set(data.map(d => d.method)));
    jurisdictions = Array.from(new Set(data.map(d => d.jurisdiction))).sort();

    renderOptions("year-group", years, selectedYears, onYearChange, onYearSelectAll);
    renderOptions("method-group", methods, selectedMethods, onMethodChange, null);
    renderOptions("jurisdiction-group", jurisdictions, selectedJurisdictions, onJurisdictionChange, onJurisdictionSelectAll);
  }
  function renderDropdowns() {
    renderOptions("year-group", years, selectedYears, onYearChange, onYearSelectAll);
    renderOptions("jurisdiction-group", jurisdictions, selectedJurisdictions, onJurisdictionChange, onJurisdictionSelectAll);
  }

  // ========================================================
  // 3) LOAD CSV + INITIALIZE
  // ========================================================
  // Expected columns: YEAR, JURISDICTION, Detection_Category, FINES, Fines_per_10k
  d3.csv("data/Dashboard_1.csv", d => ({
    year: +d.YEAR,
    jurisdiction: d.JURISDICTION,
    method: d.Detection_Category,
    fines: +d.FINES,
    finesPer10k: +d.Fines_per_10k
  })).then(data => {
    allData = data.filter(d => d.jurisdiction);
    years = Array.from(new Set(allData.map(d => d.year))).sort(d3.ascending);
    methods = Array.from(new Set(allData.map(d => d.method)));
    jurisdictions = Array.from(new Set(allData.map(d => d.jurisdiction))).sort();

    // Default to all selected
    selectedYears         = years.slice();
    selectedMethods       = methods.slice();
    selectedJurisdictions = jurisdictions.slice();

    generateDropdownOptions(allData);

    // Reset‐filters button (if present)
    document.querySelector(".reset-btn")?.addEventListener("click", () => {
      selectedYears         = years.slice();
      selectedMethods       = methods.slice();
      selectedJurisdictions = jurisdictions.slice();
      generateDropdownOptions(allData);
      updateCharts();
    });

    updateCharts();
  });


  // ========================================================
  // 4) MAIN “updateCharts” ROUTINE (calls all four updaters)
  // ========================================================
  function updateCharts() {
    updateDynamicSummary();  // <-- new
    updateSummaryChart();    // <-- single‐line “Annual Fines from Speeding”
    updateTopYearsSummary();
    updateBarChart();        // <-- per‐10k bar chart
    updateLineChart();       // <-- by‐jurisdiction line chart
  }


  // ========================================================
  // 5) UPDATE DYNAMIC SUMMARY 
  // ========================================================
  function updateDynamicSummary() {
    // 5.1 Filter data by all three criteria
    const filtered = allData.filter(d =>
      selectedYears.includes(d.year) &&
      selectedMethods.includes(d.method) &&
      selectedJurisdictions.includes(d.jurisdiction)
    );

    // 5.2 Compute sums
    const totalFines  = d3.sum(filtered, d => d.fines);
    const policeFines = d3.sum(filtered.filter(d => d.method === "Police Issued"), d => d.fines);
    const cameraFines = d3.sum(filtered.filter(d => d.method === "Software Detection"), d => d.fines);

    // 5.3 Update the three <div id="..."> elements
    d3.select("#total-fines").text(totalFines.toLocaleString());
    d3.select("#police-fines").text(policeFines.toLocaleString());
    d3.select("#camera-fines").text(cameraFines.toLocaleString());

    // 5.4 Update the “year” label under “Total speeding infringements”
    let yearLabel;
    if (selectedYears.length === 1) {
      yearLabel = selectedYears[0];
    } else if (selectedYears.length > 1) {
      const sorted = selectedYears.slice().sort((a,b) => a-b);
      yearLabel = `${sorted[0]}–${sorted[sorted.length - 1]}`;
    } else {
      yearLabel = "—";
    }
    d3.select("#summary-year-label").text(yearLabel);
  }


  // ========================================================
  // 6) UPDATE SINGLE‐LINE “Annual Fines from Speeding”
  // ========================================================
  function updateSummaryChart() {
    // 1. Filter by YEAR + JURISDICTION only (ignore selectedMethods here)
    const filtered = allData.filter(d =>
      selectedYears.includes(d.year) &&
      selectedJurisdictions.includes(d.jurisdiction)
    );

    // 2. Roll up total fines by [method][year]
    //    This will give a Map like:
    //    { "Software Detection" ⇒ Map { 2008 ⇒ 590408, 2009 ⇒ 513616, … },
    //      "Police Issued"      ⇒ Map { 2017 ⇒ 253949, 2018 ⇒ 237017, … } }
    const rollupByMethod = d3.rollup(
      filtered,
      v => d3.sum(v, d => d.fines),
      d => d.method,
      d => d.year
    );

    // 3. Build two series arrays—one for each method—covering all selectedYears
    const methodsToPlot = ["Software Detection", "Police Issued"];
    const series = methodsToPlot.map(methodName => {
      // Get the inner Map of year⇒sum for this method (or an empty Map if none)
      const yearMap = rollupByMethod.get(methodName) || new Map();

      // For each selected year, either pull the sum or use zero
      const values = selectedYears
        .slice().sort(d3.ascending)
        .map(yr => ({
          year: yr,
          total: yearMap.has(yr) ? yearMap.get(yr) : 0
        }));

      return {
        method: methodName,
        values: values
      };
    });

    // 4. Scales (shared X and Y for both lines)
    const x = d3.scalePoint()
      .domain(selectedYears.slice().sort(d3.ascending))
      .range([0, width]);

    const y = d3.scaleLinear()
      .domain([
        0,
        d3.max(series, s => d3.max(s.values, v => v.total)) || 0
      ])
      .nice()
      .range([height, 0]);

    // 5. Axes
    gSummary.select(".x-axis")
      .transition().duration(800)
      .call(d3.axisBottom(x))
      .selectAll("text")
      .attr("transform", "rotate(-45)")
      .style("text-anchor", "end");

    gSummary.select(".y-axis")
      .transition().duration(800)
      .call(d3.axisLeft(y));

    // X‐axis LABEL
    gSummary.selectAll(".x-axis-label").data([0]).join("text")
      .attr("class", "x-axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 50)        
      .text("Year");

    // Y‐axis LABEL
    gSummary.selectAll(".y-axis-label").data([0]).join("text")
      .attr("class", "y-axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", `translate(${-70}, ${height/2}) rotate(-90)`)
      .text("Total Fines");

    // 6. Line generator
    const lineGen = d3.line()
      .x(d => x(d.year))
      .y(d => y(d.total));

    // 7. COLOR for each method (two fixed colors)
    const color = d3.scaleOrdinal()
      .domain(methodsToPlot)
      .range(["#1f77b4", "#ff7f0e"]); // blue = Software, orange = Police

    // ────────────────
    // 7A) DRAW/UPDATE PATHS
    // ────────────────
    const paths = gSummary.selectAll(".summary-line")
      .data(series, d => d.method);

    // EXIT
    paths.exit()
      .transition().duration(600)
      .style("opacity", 0)
      .remove();

    // UPDATE existing lines
    paths.transition().duration(800)
      .attr("stroke", d => color(d.method))
      .attr("d", d => lineGen(d.values));

    // ENTER new lines
    paths.enter().append("path")
      .attr("class", "summary-line")
      .attr("fill", "none")
      .attr("stroke", d => color(d.method))
      .attr("stroke-width", 2)
      .attr("d", d => lineGen(d.values))
      .style("opacity", 0)
      .transition().duration(800)
      .style("opacity", 1);

    // ─────────────────────────
    // 7B) DRAW/UPDATE POINTS
    // ─────────────────────────
    // Flatten every (method,year,total) into a single array of points:
    const pointsData = series.flatMap(s =>
      s.values.map(v => ({
        method: s.method,
        year: v.year,
        total: v.total
      }))
    );

    const circles = gSummary.selectAll(".summary-point")
      .data(pointsData, d => d.method + "-" + d.year);

    // EXIT
    circles.exit()
      .transition().duration(300)
      .attr("r", 0)
      .remove();

    // UPDATE
    circles.transition().duration(800)
      .attr("cx", d => x(d.year))
      .attr("cy", d => y(d.total))
      .attr("fill", d => color(d.method));

    // ENTER
    circles.enter().append("circle")
      .attr("class", "summary-point")
      .attr("r", 0)
      .attr("cx", d => x(d.year))
      .attr("cy", d => y(d.total))
      .attr("fill", d => color(d.method))
      .style("opacity", 0.8)
      .on("mouseover", (event, d) => {
        tooltip
          .style("opacity", 1)
          .html(
            `<strong>${d.method}</strong><br/>Year: ${d.year}<br/>Fines: ${d.total.toLocaleString()}`
          )
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mousemove", event => {
        tooltip
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mouseout", () => tooltip.style("opacity", 0))
      .transition().delay(200).duration(800)
      .attr("r", 4);

    // ──────────────────────────────────────
    // 8) LEGEND 
    // ──────────────────────────────────────

    const legend = gSummary.selectAll(".method-legend")
      .data(methodsToPlot);

    // EXIT
    legend.exit().remove();

    // ENTER
    const legEnter = legend.enter().append("g")
      .attr("class", "method-legend")
      .attr("transform", (d, i) => `translate(${width + 20}, ${i * 20})`);

    legEnter.append("rect")
      .attr("width", 10)
      .attr("height", 10)
      .attr("fill", d => color(d));

    legEnter.append("text")
      .attr("x", 15)
      .attr("y", 10)
      .style("font-size", "12px")
      .text(d => d);

    // UPDATE (just in case)
    legend.select("rect").attr("fill", d => color(d));
    legend.select("text").text(d => d);

    // ──────────────────────────────────────
    // 9) UPDATE CHART TITLE to reflect filters
    // ──────────────────────────────────────
    const ylab = selectedYears.slice().sort((a,b) => a-b).join(", ");
    const jlab = selectedJurisdictions.join(", ");
    gSummary.select(".chart-title")
      .transition().duration(400).style("opacity", 0)
      .transition().duration(400)
      .text(`Annual Fines by Method: Years [${ylab}] · Jurisdictions [${jlab}]`)
      .style("opacity", 1);
  }

  function updateTopYearsSummary() {
    // 1) FILTER by year & jurisdiction only (we want total across both methods)
    const filtered = allData.filter(d =>
      selectedYears.includes(d.year) &&
      selectedJurisdictions.includes(d.jurisdiction)
    );

    // 2) ROLL UP total fines BY YEAR
    const sumByYear = d3.rollup(
      filtered,
      v => d3.sum(v, d => d.fines),
      d => d.year
    );

    // 3) Convert to [ { year, total }, ... ] and sort DESC
    const yearTotals = Array.from(sumByYear, ([year, total]) => ({ year, total }))
      .sort((a, b) => b.total - a.total);

    // 4) Take top 3 entries (if fewer than 3 years are selected, just show all)
    const top3 = yearTotals.slice(0, 3);

    // 5) Select the container and bind top3 data
    const container = d3.select(".top-years-summary");
    container.html(""); // clear out old cards

    // 6) For each of the top 3, append a small-card DIV
    top3.forEach(item => {
      const card = container.append("div")
        .attr("class", "summary-card small-card");

      card.append("div")
        .attr("class", "small-number")
        .text(item.total.toLocaleString());

      card.append("div")
        .attr("class", "small-label")
        .text(item.year);
    });
  }
  // ========================================================
  // 7) UPDATE BAR CHART “Fines per 10k by Jurisdiction”
  // ========================================================
  function updateBarChart() {
    const filtered = allData.filter(d =>
      selectedYears.includes(d.year) &&
      selectedMethods.includes(d.method) &&
      selectedJurisdictions.includes(d.jurisdiction)
    );

    const rollup = d3.rollup(
      filtered,
      v => d3.mean(v, d => d.finesPer10k),
      d => d.jurisdiction
    );
    const data = Array.from(rollup, ([jur, val]) => ({ jurisdiction: jur, total: val }))
      .sort((a, b) => d3.ascending(a.jurisdiction, b.jurisdiction));

    const x = d3.scaleBand()
      .domain(data.map(d => d.jurisdiction))
      .range([0, width])
      .padding(0.1);
    const y = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.total) || 0]).nice()
      .range([height, 0]);

    gBar.select(".x-axis")
      .transition().duration(800)
      .call(d3.axisBottom(x))
      .selectAll("text")
      .attr("transform", "rotate(-45)")
      .style("text-anchor", "end");
    gBar.select(".y-axis")
      .transition().duration(800)
      .call(d3.axisLeft(y));

    // X‐axis LABEL
    gBar.selectAll(".x-axis-label").data([0]).join("text")
      .attr("class", "x-axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 50)
      .text("Jurisdiction");

    // Y‐axis LABEL
    gBar.selectAll(".y-axis-label").data([0]).join("text")
      .attr("class", "y-axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", `translate(${-50}, ${height/2}) rotate(-90)`)
      .text("Avg Fines per 10 000");

    const bars = gBar.selectAll(".bar")
      .data(data, d => d.jurisdiction);
    bars.exit()
      .transition().duration(600)
      .attr("y", height)
      .attr("height", 0)
      .remove();
    bars.transition().duration(800)
      .attr("x", d => x(d.jurisdiction))
      .attr("y", d => y(d.total))
      .attr("width", x.bandwidth())
      .attr("height", d => height - y(d.total));
    bars.enter().append("rect")
      .attr("class", "bar")
      .attr("x", d => x(d.jurisdiction))
      .attr("width", x.bandwidth())
      .attr("y", height)
      .attr("height", 0)
      .on("mouseover", (event, d) => {
        tooltip
          .style("opacity", 1)
          .html(`<strong>${d.jurisdiction}</strong><br/>Per‐10k: ${d.total.toLocaleString()}`)
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mousemove", (event) => {
        tooltip
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mouseout", () => {
        tooltip.style("opacity", 0);
      })
      .transition().delay(200).duration(800)
      .attr("y", d => y(d.total))
      .attr("height", d => height - y(d.total));

    // Re‐attach tooltip listeners on updated bars
    gBar.selectAll(".bar")
      .on("mouseover", (event, d) => {
        tooltip
          .style("opacity", 1)
          .html(`<strong>${d.jurisdiction}</strong><br/>Per‐10k: ${d.total.toLocaleString()}`)
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mousemove", (event) => {
        tooltip
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mouseout", () => {
        tooltip.style("opacity", 0);
      });

    const ylab = selectedYears.slice().sort((a,b) => a-b).join(", ");
    const mlab = selectedMethods.map(m => m.replace(" Detection", "")).join(", ");
    const jlab = selectedJurisdictions.join(", ");
    gBar.select(".chart-title")
      .transition().duration(400).style("opacity", 0)
      .transition().duration(400)
      .text(`Per‐10 000 Fines: Years [${ylab}] · Methods [${mlab}] · Jurisdictions [${jlab}]`)
      .style("opacity", 1);
  }


  // ========================================================
  // 8) UPDATE “Annual Fines by Jurisdiction” LINE CHART
  // ========================================================
  function updateLineChart() {
    const filtered = allData.filter(d =>
      selectedYears.includes(d.year) &&
      selectedMethods.includes(d.method) &&
      selectedJurisdictions.includes(d.jurisdiction)
    );

    const rollup = d3.rollup(
      filtered,
      v => d3.sum(v, d => d.fines),
      d => d.jurisdiction,
      d => d.year
    );
    const series = Array.from(rollup, ([jur, ym]) => ({
      jurisdiction: jur,
      values: selectedYears.slice().sort(d3.ascending).map(yr => ({ year: yr, sum: ym.get(yr) || 0 }))
    }));

    const x2 = d3.scalePoint()
      .domain(selectedYears.slice().sort(d3.ascending))
      .range([0, width]);
    const y2 = d3.scaleLinear()
      .domain([0, d3.max(series, s => d3.max(s.values, v => v.sum)) || 0])
      .nice()
      .range([height, 0]);

    gLine.select(".x-axis")
      .transition().duration(800)
      .call(d3.axisBottom(x2))
      .selectAll("text")
      .attr("transform", "rotate(-45)")
      .style("text-anchor", "end");
    gLine.select(".y-axis")
      .transition().duration(800)
      .call(d3.axisLeft(y2));

    // X‐axis LABEL
    gLine.selectAll(".x-axis-label").data([0]).join("text")
      .attr("class", "x-axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 50)
      .text("Year");

    // Y‐axis LABEL
    gLine.selectAll(".y-axis-label").data([0]).join("text")
      .attr("class", "y-axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", `translate(${-70}, ${height/2}) rotate(-90)`)
      .text("Total Fines");



    const color = d3.scaleOrdinal(d3.schemeCategory10)
      .domain(selectedJurisdictions);

    const line = d3.line()
      .x(d => x2(d.year))
      .y(d => y2(d.sum));

    const lines = gLine.selectAll(".line")
      .data(series, d => d.jurisdiction);
    lines.exit()
      .transition().duration(600)
      .style("opacity", 0)
      .remove();
    lines.transition().duration(800)
      .attr("stroke", d => color(d.jurisdiction))
      .attr("d", d => line(d.values));
    lines.enter().append("path")
      .attr("class", "line")
      .attr("fill", "none")
      .attr("stroke", d => color(d.jurisdiction))
      .attr("d", d => line(d.values))
      .style("opacity", 0)
      .transition().duration(800)
      .style("opacity", 1);

    // Legend (unchanged)
    const legend = gLine.selectAll(".legend")
      .data(series, d => d.jurisdiction);
    legend.exit().remove();
    const legEnter = legend.enter().append("g")
      .attr("class", "legend");
    legEnter.append("rect").attr("width", 10).attr("height", 10);
    legEnter.append("text").attr("x", 15).attr("y", 10).style("font-size", "12px");
    const allLegends = legEnter.merge(legend);
    allLegends
      .attr("transform", (d, i) => `translate(${width + 20},${20 * i})`);
    allLegends.select("rect")
      .attr("fill", d => color(d.jurisdiction));
    allLegends.select("text")
      .text(d => d.jurisdiction);

    // Draw points for tooltip
    const pointsData = series.flatMap(s =>
      s.values.map(v => ({
        jurisdiction: s.jurisdiction,
        year: v.year,
        sum: v.sum
      }))
    );
    const circles = gLine.selectAll("circle")
      .data(pointsData, d => d.jurisdiction + "-" + d.year);
    circles.exit()
      .transition().duration(300)
      .attr("r", 0)
      .remove();
    circles.transition().duration(800)
      .attr("cx", d => x2(d.year))
      .attr("cy", d => y2(d.sum))
      .attr("fill", d => color(d.jurisdiction));
    circles.enter().append("circle")
      .attr("r", 0)
      .attr("cx", d => x2(d.year))
      .attr("cy", d => y2(d.sum))
      .attr("fill", d => color(d.jurisdiction))
      .style("opacity", 0.8)
      .on("mouseover", (event, d) => {
        tooltip
          .style("opacity", 1)
          .html(`<strong>${d.jurisdiction}</strong><br/>Year: ${d.year}<br/>Fines: ${d.sum.toLocaleString()}`)
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mousemove", (event) => {
        tooltip
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mouseout", () => {
        tooltip.style("opacity", 0);
      })
      .transition().duration(800)
      .attr("r", 4);

    const ylab = selectedYears.slice().sort((a,b) => a-b).join(", ");
    const mlab = selectedMethods.map(m => m.replace(" Detection", "")).join(", ");
    const jlab = selectedJurisdictions.join(", ");
    gLine.select(".chart-title")
      .transition().duration(400).style("opacity", 0)
      .transition().duration(400)
      .text(`Annual Total Fines: Years [${ylab}] · Methods [${mlab}] · Jurisdictions [${jlab}]`)
      .style("opacity", 1);
  }

})();
