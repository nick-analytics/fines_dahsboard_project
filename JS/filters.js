

function setupFilters({ data, filters, onChange }) {
  if (!Array.isArray(data) || data.length === 0) {
    console.warn("No data provided.");
    return;
  }

  filters.forEach(({ id, field, label }) => {
    const menu = document.getElementById(id); 

    if (!menu) {
      console.warn(`Dropdown menu not found for ID: ${id}`);
      return;
    }

    
    menu.innerHTML = "";

    
    menu.innerHTML += `
      <label><input type="checkbox" value="all" checked> ${label}</label>
    `;

   
    const uniqueValues = Array.from(new Set(data.map(d => d[field]))).sort();

   
    uniqueValues.forEach(val => {
      menu.innerHTML += `
        <label><input type="checkbox" value="${val}"> ${val}</label>
      `;
    });

    
    setupAllLogic(id, onChange);
  });
}

if (window.activeMapType === "location") {
  window.updateLocationHeatmapByAge("All Ages");
  d3.select(".summary-bar-demographics").html("");
}
 //dynamicaaly set up age group buttons from data. 
function renderAgeButtons(data) {
  const ageGroups = Array.from(
    new Set(
      data.map(d => d.AGE_GROUP || d.ageGroup).filter(Boolean)
    )
  ).sort();

  const container = document.getElementById("age-buttons");
  container.innerHTML = "";

  const createBtn = (label, groupValue) => {
    const btn = document.createElement("button");
    btn.textContent = label;

   btn.onclick = () => {
      setActiveButton(btn, "#age-buttons button");
      window.activeAgeGroup = groupValue;
      window.activeJurisdiction = "All";
      window.activeLocation = null;

      if (window.activeMapType === "jurisdiction") {
        window.mapFilters.updateHeatmapByAge(window.activeAgeGroup);
        renderNationalSummary();
        renderAgeBreakdownChart(groupValue);
      } else {
        window.updateLocationHeatmapByAge(groupValue);

        if (groupValue === "All Ages") {
          renderNationalSummary();
        } else {
          window.activeLocation = "All"; // explicitly set it
          renderLocationSummary("All");
        }
      }
    };

    container.appendChild(btn);
  };

  createBtn("All Ages", "All Ages");
  ageGroups.forEach(age => createBtn(age, age));

  // Initial state
  window.activeAgeGroup = "All Ages";
}

//create detection filters 
function renderDetectionFilter(data) {
  const categoryField = "detectionCategory";
  const categories = Array.from(new Set(data.map(d => d[categoryField]))).sort();
  const container = document.getElementById("detection-filter");
  container.innerHTML = "";

const createBtn = (label, value) => {
  const btn = document.createElement("button");
  btn.textContent = label;
  btn.onclick = () => {
    setActiveButton(btn, "#detection-filter button");
    window.activeDetectionCategory = value;

    if (window.activeMapType === "location") {
      window.updateLocationHeatmapByAge(window.activeAgeGroup || "All Ages");
    } else {
      updateHeatmapByAge(window.activeAgeGroup || "All Ages");
      renderAgeBreakdownChart(window.activeAgeGroup); // 🔧 Add this line
    }
  };

  container.appendChild(btn); 
};

  createBtn("All Detection Categories", "All");
  categories.forEach(cat => createBtn(cat, cat));

  
  const allBtn = container.querySelector("button:first-child");
  setActiveButton(allBtn, "#detection-filter button");
  window.activeDetectionCategory = "All";
}


function setActiveButton(selected, scope) {
  if (!selected) {
    console.warn("setActiveButton was called with null");
    return;
  }
  document.querySelectorAll(scope).forEach(btn => btn.classList.remove("active"));
  selected.classList.add("active");
}


// filter update for age filtering. 
function updateHeatmapByAge(ageGroup) {
  window.activeAgeGroup = ageGroup;
  const detection = window.activeDetectionCategory || "All";

  const filtered = window.jurisdictionData.filter(d => {
    const matchAge = ageGroup === "All Ages" || d.ageGroup === ageGroup;
    const matchDetection = detection === "All" || d.detectionCategory === detection;
    return matchAge && matchDetection;
  });

  const finesMap = window.aggregateFinesByJurisdiction(filtered, ageGroup);
  const colorScale = window.generateColorScale(Array.from(finesMap.values()));

  d3.select("#map-svg").selectAll("path")
    .transition()
    .duration(500)
    .attr("fill", d => {
      const key = JURISDICTION_MAP[d.properties.STE_NAME21];
      const val = finesMap.get(key);
      return val ? colorScale(val) : "#ccc";
    });
    window.renderLegend(colorScale);

  if (window.activeJurisdiction === "All") {
    renderNationalSummary();
  }
  
}

// age filtering for Location map. 
window.updateLocationHeatmapByAge = function(ageGroup) {
  window.activeAgeGroup = ageGroup;
  const detection = window.activeDetectionCategory || "All";

  const filtered = window.locationData.filter(d => {
    const matchAge = ageGroup === "All Ages" || d.ageGroup === ageGroup;
    const matchDetection = detection === "All" || d.detectionCategory === detection;
    return matchAge && matchDetection;
  });

  const finesMap = new Map();
  filtered.forEach(d => {
    const loc = d.location?.trim();
    const fines = +d.fines;
    if (!finesMap.has(loc)) {
      finesMap.set(loc, 0);
    }
    finesMap.set(loc, finesMap.get(loc) + fines);
  });

  const colorScale = window.generateColorScale(Array.from(finesMap.values()));
  const paths = d3.select("#location-map-svg").selectAll("path");

  paths.transition()
    .duration(500)
    .attr("fill", d => {
      const key = d.properties?.RA_NAME21?.trim();
      const val = finesMap.get(key);
      return val ? colorScale(val) : "#ccc";
    });

  window.setupTooltipHandlers(
    paths,
    finesMap,
    d => d.properties?.RA_NAME21?.trim(),
    d3.select("#location-tooltip")
  );
    window.renderLegend(colorScale, "location-legend");
  
  if (ageGroup === "All Ages") {
    renderNationalSummary();  
  } else if (window.activeLocation && window.activeLocation !== "All") {
    renderLocationSummary(window.activeLocation); 
  } else {
    renderLocationSummary("All"); 
  }

  // summary bar chart for age breakdown. 
  renderAgeBreakdownChart(ageGroup);  
};
function updateSummaryBar() {
  const age = window.activeAgeGroup || "All Ages";
  const detect = window.activeDetectionCategory || "All Detection Categories";
  const jur = window.activeJurisdiction || "All";

  const seenKeys = new Set();
  const deduped = [];

  window.jurisdictionData.forEach(d => {
    const matchAge = age === "All Ages" || d.AGE_GROUP === age;
    const matchDetection = detect === "All" || d.Detection_Category === detect;
    const matchJurisdiction = jur === "All" || d.JURISDICTION === jur;

    if (matchAge && matchDetection && matchJurisdiction) {
      const key = `${d.JURISDICTION}|${d.AGE_GROUP}|${d.Detection_Category}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        deduped.push(d);
      }
    }
  });

  const grouped = d3.group(deduped, d => d.JURISDICTION, d => d.AGE_GROUP);

  let summaryText = "";

  grouped.forEach((ageMap, jurisdiction) => {
    const total = d3.sum(Array.from(ageMap.values()).flat(), d => d.Sum_FINES_JUR);
    summaryText += `*** ${jurisdiction.toUpperCase()}: ${total.toLocaleString()} TOTAL FINES\n`;

    ageMap.forEach((rows, ageGroup) => {
      const ageTotal = d3.sum(rows, d => d.Sum_FINES_JUR);
      summaryText += `• ${ageGroup}: ${ageTotal.toLocaleString()} fines\n`;
    });
    summaryText += `\n`;
  });

  d3.select(".summary-bar-demographics").html(
  summaryText
    .trim()
    .split("\n")
    .map(line => line.startsWith("***")
      ? `<mark>${line.replace("*** ", "")}</mark>`
      : line
    )
    .join("<br>")
);

}
// sumamry bar jursidciton sumamry 
window.renderJurisdictionSummary = function (jurisdiction) {
  const selectedAge = window.activeAgeGroup || "All Ages";
  const selectedDetect = window.activeDetectionCategory || "All";

  window.activeJurisdiction = jurisdiction;

 const filtered = window.jurisdictionData.filter(d => {
  const matchJur = d.jurisdiction === jurisdiction;
  const matchDetect = selectedDetect === "All" || d.detectionCategory === selectedDetect;
  return matchJur && matchDetect; 
});

  const grouped = d3.group(filtered, d => d.ageGroup);
  const chartData = [];

  grouped.forEach((rows, ageGroup) => {
    const total = d3.sum(rows, d => d.fines);
    chartData.push({ label: ageGroup, value: total });
  });

  renderSummaryBarCharts(chartData);
};

// sumamry bar location sumamry 
function renderLocationSummary(location = null) {
  const age = window.activeAgeGroup || "All Ages";
  const detect = window.activeDetectionCategory || "All";
  const data = window.locationData;

  window.activeLocation = location || "All";

  
  if (window.activeLocation === "All") {
    renderNationalSummary(); 
    return;
  }

  
  const filtered = data.filter(d => {
    const matchLocation = d.location === window.activeLocation;
    const matchDetect = detect === "All" || d.detectionCategory === detect;
    return matchLocation && matchDetect;
  });

  const grouped = d3.group(filtered, d => d.ageGroup);
  const chartData = [];

  grouped.forEach((rows, ageGroup) => {
    const total = d3.sum(rows, d => +d.fines);
    chartData.push({ label: ageGroup, value: total });
  });

  const preferredOrder = ["0-16", "17-25", "26-39", "40-64", "65 and over", "Unknown"];
  preferredOrder.forEach(label => {
    if (!chartData.find(d => d.label === label)) {
      chartData.push({ label, value: 0 });
    }
  });

  chartData.sort((a, b) => preferredOrder.indexOf(a.label) - preferredOrder.indexOf(b.label));

  renderSummaryBarCharts(chartData);
}

// summary abr top bar chart for inital state 
function renderNationalSummary() {
  const detection = window.activeDetectionCategory || "All";
  const isLocation = window.activeMapType === "location";
  const data = isLocation ? window.locationData : window.jurisdictionData;

  
  const filtered = data.filter(d => {
    const detectMatch = detection === "All" || d.detectionCategory === detection;
    return detectMatch;
  });

  const grouped = d3.group(filtered, d => d.ageGroup);
  const chartData = [];

  grouped.forEach((rows, ageGroup) => {
    const total = d3.sum(rows, d => d.fines);
    chartData.push({ label: ageGroup, value: total });
  });

  const preferredOrder = ["0-16", "17-25", "26-39", "40-64", "65 and over", "Unknown"];
  preferredOrder.forEach(label => {
    if (!chartData.find(d => d.label === label)) {
      chartData.push({ label, value: 0 });
    }
  });

  chartData.sort((a, b) => preferredOrder.indexOf(a.label) - preferredOrder.indexOf(b.label));

  renderSummaryBarCharts(chartData);
}



// age break down for location. 
function renderAgeBreakdownChart(ageGroup) {
  const detection = window.activeDetectionCategory || "All";
  const isLocation = window.activeMapType === "location";
  const data = isLocation ? window.locationData : window.jurisdictionData;

  const filtered = data.filter(d => {
    return (
      d.ageGroup === ageGroup &&
      (detection === "All" || d.detectionCategory === detection)
    );
  });

  const groupField = isLocation ? "location" : "jurisdiction";
  const grouped = d3.group(filtered, d => d[groupField]);

  const chartData = [];
  grouped.forEach((rows, region) => {
    const total = d3.sum(rows, d => +d.fines);
    chartData.push({ label: region, value: total });
  });

  renderBreakdownChart(chartData);
}


// render the age break down chart 
function renderBreakdownChart(data) {
  const container = d3.select("#age-breakdown-bar");
  container.selectAll("*").remove();

  if (!data.length) {
    container.append("p").text("No data available.");
    return;
  }

  const maxValueLength = d3.max(data, d => d.value.toLocaleString().length);
  const dynamicRightMargin = Math.max(30, maxValueLength * 8); 

  const margin = { top: 20, right: dynamicRightMargin, bottom: 40, left: 120 };
  const width = 700;
  const barHeight = 40;
  const height = data.length * barHeight;

  container.append("h3")
    .text("Age by Jurisdiction / Location")
    .style("margin-bottom", "10px")
    .style("font-size", "18px")
    .style("color", "#333");

  const svg = container.append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const x = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.value) || 1])
    .range([0, width]);

  const y = d3.scaleBand()
    .domain(data.map(d => d.label))
    .range([0, height])
    .padding(0.2);

  svg.append("g")
    .call(d3.axisLeft(y));

  svg.selectAll("rect")
    .data(data)
    .enter()
    .append("rect")
    .attr("x", 0)
    .attr("y", d => y(d.label))
    .attr("height", y.bandwidth())
    .attr("width", d => x(d.value))
    .attr("fill", "#005fa3");

  svg.selectAll(".value")
    .data(data)
    .enter()
    .append("text")
    .attr("x", d => x(d.value) + 5)
    .attr("y", d => y(d.label) + y.bandwidth() / 2 + 4)
    .text(d => d.value.toLocaleString())
    .style("font-size", "12px");

 
svg.append("text")
  .attr("x", width / 2)
  .attr("y", height + margin.bottom - 5)
  .attr("text-anchor", "middle")
  .style("font-size", "14px")
  .style("font-weight", "bold")
  .style("fill", "#222")
  .text("Number of Fines");


svg.append("text")
  .attr("transform", `translate(-160, ${height / 2}) rotate(-90)`)
  .attr("text-anchor", "middle")
  .style("font-size", "14px")
  .style("font-weight", "bold")
  .style("fill", "#222")
  .text("Jurisdiction / Location");
}






document.getElementById("reset-summary").addEventListener("click", () => {
  window.activeJurisdiction = "All";
  window.activeAgeGroup = "All Ages";
  window.activeDetectionCategory = "All";

  const ageAll = document.querySelector("#age-buttons button:first-child");
  const detectAll = document.querySelector("#detection-filter button:first-child");

  if (ageAll) setActiveButton(ageAll, "#age-buttons button");
  if (detectAll) setActiveButton(detectAll, "#detection-filter button");

  if (window.activeMapType === "jurisdiction") {
    updateHeatmapByAge("All Ages");
    renderNationalSummary();
  }

if (window.activeMapType === "location") {
  window.activeLocation = null; 
  window.updateLocationHeatmapByAge("All Ages");
  renderLocationSummary(); 
}
});

function renderSummaryBarCharts(summaryData) {
  const container = d3.select(".summary-bar-demographics");
  container.selectAll("*").remove(); 

  container.append("h3")
    .text("National Age Breakdown")
    .style("margin-bottom", "10px")
    .style("font-size", "18px")
    .style("color", "#333");
    let regionLabel = null;
    if (window.activeMapType === "jurisdiction" && window.activeJurisdiction !== "All") {
      regionLabel = `Selected Jurisdiction: ${window.activeJurisdiction}`;
    } else if (window.activeMapType === "location" && window.activeLocation) {
      regionLabel = `Selected Location: ${window.activeLocation}`;
    }

    if (regionLabel) {
      container.append("p")
        .text(regionLabel)
        .style("margin-top", "-8px")
        .style("margin-bottom", "12px")
        .style("font-size", "13px")
        .style("color", "#444")
        .style("font-weight", "500");
    }

      if (!summaryData || summaryData.length === 0) {
        container.append("p")
          .text("No data available")
          .style("color", "#555")
          .style("font-size", "1rem");
        return;
      }

  const longestLabel = d3.max(summaryData, d => d.value.toLocaleString().length);
  const dynamicRightMargin = Math.max(80, longestLabel * 8); 

  const margin = { top: 20, right: dynamicRightMargin, bottom: 30, left: 120 };
  const width = 400;
  const barHeight = 30;
  const height = summaryData.length * barHeight;

  const svg = container.append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const x = d3.scaleLinear()
    .domain([0, d3.max(summaryData, d => d.value) || 1])
    .range([0, width]);

  const y = d3.scaleBand()
    .domain(summaryData.map(d => d.label))
    .range([0, height])
    .padding(0.2);

  svg.append("g")
    .call(d3.axisLeft(y))
    .selectAll("text")
    .style("font-size", "12px");

  svg.selectAll("rect")
    .data(summaryData)
    .enter()
    .append("rect")
    .attr("x", 0)
    .attr("y", d => y(d.label))
    .attr("height", y.bandwidth())
    .attr("width", d => x(d.value))
    .attr("fill", "#005fa3");

  svg.selectAll(".value-label")
    .data(summaryData)
    .enter()
    .append("text")
    .attr("class", "value-label")
    .attr("x", d => x(d.value) + 5)
    .attr("y", d => y(d.label) + y.bandwidth() / 2 + 5)
    .text(d => d.value.toLocaleString())
    .style("fill", "#333")
    .style("font-size", "12px");

    svg.append("text")
  .attr("x", width / 2)
  .attr("y", height + margin.bottom - 5)
  .attr("text-anchor", "middle")
  .style("font-size", "14px")
  .style("font-weight", "bold")
  .style("fill", "#222")
  .text("Number of Fines");


svg.append("text")
  .attr("transform", `translate(${-margin.left + 20}, ${height / 2}) rotate(-90)`)
  .attr("text-anchor", "middle")
  .style("font-size", "14px")
  .style("font-weight", "bold")
  .style("fill", "#222")
  .text("Age Group");
}


window.mapFilters = {
  renderAgeButtons,
  renderDetectionFilter,
  setActiveButton,
  updateHeatmapByAge
  
};

window.setupFilters = setupFilters;
