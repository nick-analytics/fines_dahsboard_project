const svg = d3.select("#map-svg");
const tooltip = d3.select("#jurisdiction-tooltip");

svg
  .attr("viewBox", `0 0 ${window.mapWidth} ${window.mapHeight}`)
  .attr("preserveAspectRatio", "xMidYMid meet")
  .classed("responsive-svg", true);

const JURISDICTION_MAP = {
  "New South Wales": "NSW",
  "Victoria": "VIC",
  "Queensland": "QLD",
  "South Australia": "SA",
  "Western Australia": "WA",
  "Tasmania": "TAS",
  "Northern Territory": "NT",
  "Australian Capital Territory": "ACT"
};

// ⬇️ Wrap the whole map logic in a global function
window.initJurisdictionMap = function () {
  Promise.all([loadStatesTopo()]).then(([topoData]) => {
    const jurisdictionData = window.jurisdictionData;

    if (!jurisdictionData || !Array.isArray(jurisdictionData)) {
      console.error("Jurisdiction data is missing or invalid");
      return;
    }

    // Setup filters and national summary
    window.mapFilters.renderAgeButtons(jurisdictionData);
    window.mapFilters.renderDetectionFilter(jurisdictionData);
    window.activeJurisdiction = "All";
    renderNationalSummary();

    const finesMap = window.aggregateFinesByJurisdiction(jurisdictionData, "All Ages");

    const layerName = Object.keys(topoData.objects)[0];
    const geoData = topojson.feature(topoData, topoData.objects[layerName]);

    const projection = d3.geoMercator().fitExtent(
      [[window.mapPadding, window.mapPadding], [window.mapWidth - window.mapPadding, window.mapHeight - window.mapPadding]],
      geoData
    );

    const path = d3.geoPath().projection(projection);

    const colorScale = window.generateColorScale(Array.from(finesMap.values()));
    window.renderLegend(colorScale);

    svg.selectAll("path")
      .data(geoData.features)
      .enter()
      .append("path")
      .attr("d", path)
      .attr("fill", d => {
        const key = JURISDICTION_MAP[d.properties.STE_NAME21];
        const val = finesMap.get(key);
        return val ? colorScale(val) : "#ccc";
      })
      .attr("stroke", "#333")
      .attr("stroke-width", 1)
      .on("click", (event, d) => {
        const selected = JURISDICTION_MAP[d.properties.STE_NAME21];
        window.activeJurisdiction = selected;

        const preFilter = jurisdictionData.filter(entry => {
          const detectVal = entry.Detection_Category_JUR || entry.Detection_Category;
          const detectMatch = window.activeDetectionCategory === "All" || detectVal === window.activeDetectionCategory;
          const ageMatch = window.activeAgeGroup === "All Ages" || entry.AGE_GROUP === window.activeAgeGroup;
          const jurMatch = entry.JURISDICTION === selected;
          return detectMatch && ageMatch && jurMatch;
        });

        console.log("filtered (raw):", preFilter.length);
        console.log("Global state after click:", {
          activeAgeGroup: window.activeAgeGroup,
          activeDetectionCategory: window.activeDetectionCategory,
          activeJurisdiction: window.activeJurisdiction,
        });

        renderJurisdictionSummary(selected);
      });

    setupTooltipHandlers(
      svg.selectAll("path"),
      finesMap,
      d => {
        const mapName = d.properties?.STE_NAME21;
        return JURISDICTION_MAP[mapName];
      },
      tooltip
    );
  });
};
