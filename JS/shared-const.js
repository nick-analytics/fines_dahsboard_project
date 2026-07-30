const margin = {top: 40, right: 30, bottom: 50, left: 70};
const width = 800;
const height = 400;
const innerWidth = width - margin.left - margin.right;
const innerHeight = height - margin.top - margin.bottom;

window.mapWidth = 1200;
window.mapHeight = 800;
window.mapPadding = 50;





let innerChartS;

const tooltipWidth = 65;
const tooltipHeight = 32;

const xScale = d3.scaleLinear();
const yScale = d3.scaleLinear();
const xScaleS = d3.scaleLinear()
const yScaleS = d3.scaleLinear()
const colorScale = d3.scaleOrdinal()
// tooltips. 
window.setupTooltipHandlers = function(selection, finesMap, keyFn, tooltip) {
  selection
    .on("mouseover", function (event, d) {
      const key = keyFn(d);
      const val = finesMap.get(key);

      tooltip
        .style("visibility", "visible")
        .text(`${key} – ${val !== undefined ? val.toLocaleString() + " fines" : "No data"}`);
    })
    .on("mousemove", function (event) {
      tooltip
        .style("top", `${event.pageY + 10}px`)
        .style("left", `${event.pageX + 10}px`);
    })
    .on("mouseout", function () {
      tooltip.style("visibility", "hidden");
    });
};

// heatmap colour set up. 
window.mapColorInterpolator = d3.interpolateBlues; 
window.generateColorScale = function(values) {
  const min = d3.min(values);
  const max = d3.max(values);
  

  const interpolator = window.mapColorInterpolator;

  return d3.scaleSequential(t => interpolator(t))  
    .domain([min, max]);
};

window.aggregateFinesByJurisdiction = function (data, ageGroup) {
  const result = new Map();

  data.forEach(d => {
    const jur = (d.JURISDICTION || d.jurisdiction || "").trim().toUpperCase();
    const age = (d.AGE_GROUP || d.ageGroup || "").trim();
    const category = (d.Detection_Category || d.detectionCategory || "").trim();
    const fines = +d.fines;

    if (!jur || isNaN(fines)) return; // Skip broken rows

    const detectMatch = window.activeDetectionCategory === "All" || category === window.activeDetectionCategory;
    const ageMatch = ageGroup === "All Ages" || age === ageGroup;

    if (detectMatch && ageMatch) {
      result.set(jur, (result.get(jur) || 0) + fines);
    }
  });

  return result;
};


window.aggregateFinesByLocation = function (data, ageGroup = "All Ages", detectionCategory = "All") {
  const finesMap = new Map();

  data.forEach(d => {
    const matchAge = ageGroup === "All Ages" || d.AGE_GROUP === ageGroup;
    const matchDetection = detectionCategory === "All" || d.Detection_Category_LOC === detectionCategory;

    if (matchAge && matchDetection) {
      const loc = d.LOCATION;
      const fines = +d.Sum_FINES_LOC || 0;
      finesMap.set(loc, (finesMap.get(loc) || 0) + fines);
    }
  });

  return finesMap;
};
// legend for heatmap 
window.renderLegend = function (colorScale, containerId = "map-legend") {
  const container = d3.select(`#${containerId}`);
  container.selectAll("*").remove();

  const legendWidth = 300;
  const legendHeight = 12;

  const svg = container.append("svg")
    .attr("width", legendWidth)
    .attr("height", 40);

  const gradientId = `legend-gradient-${containerId}`;

  const defs = svg.append("defs");
  const linearGradient = defs.append("linearGradient")
    .attr("id", gradientId);

  linearGradient.selectAll("stop")
    .data(colorScale.ticks().map((t, i, arr) => ({
      offset: `${(100 * i) / (arr.length - 1)}%`,
      color: colorScale(t)
    })))
    .enter()
    .append("stop")
    .attr("offset", d => d.offset)
    .attr("stop-color", d => d.color);

  svg.append("rect")
    .attr("width", legendWidth)
    .attr("height", legendHeight)
    .attr("fill", `url(#${gradientId})`)
    .attr("y", 0);

  const legendScale = d3.scaleLinear()
    .domain(d3.extent(colorScale.domain()))
    .range([0, legendWidth]);

  const axis = d3.axisBottom(legendScale)
    .ticks(5)
    .tickFormat(d3.format("~s"));

  svg.append("g")
    .attr("transform", `translate(0, ${legendHeight})`)
    .call(axis)
    .selectAll("text")
    .style("font-size", "10px");
};
