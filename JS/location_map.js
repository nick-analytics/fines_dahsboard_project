const locationSvg = d3.select("#location-map-svg");
const locationTooltip = d3.select("#location-tooltip");

locationSvg
  .attr("viewBox", `0 0 ${window.mapWidth} ${window.mapHeight}`)
  .attr("preserveAspectRatio", "xMidYMid meet")
  .classed("responsive-svg", true);

function loadLocationMap() {
  loadLocationTopo().then(topoData => {
    const locationData = window.locationData;
    window.mapFilters.renderAgeButtons(locationData);
    window.mapFilters.renderDetectionFilter(locationData);
    window.activeLocation = null;

    renderLocationSummary("All"); 
    const finesMap = window.aggregateFinesByLocation(locationData, "All Ages", "All");

    const layerName = Object.keys(topoData.objects)[0];
    const geoData = topojson.feature(topoData, topoData.objects[layerName]);

    const projection = d3.geoMercator().fitExtent(
      [[window.mapPadding, window.mapPadding], [window.mapWidth - window.mapPadding, window.mapHeight - window.mapPadding]],
      geoData
    );

    const path = d3.geoPath().projection(projection);
    const colorScale = window.generateColorScale(Array.from(finesMap.values()));
    window.renderLegend(colorScale, "location-legend");
    renderNationalSummary();
    

    locationSvg.selectAll("path")
      .data(geoData.features)
      .enter()
      .append("path")
      .attr("d", path)
      .attr("fill", d => {
        const key = d.properties?.RA_NAME21?.trim();
        const val = finesMap.get(key);
        return val ? colorScale(val) : "#ccc";
      })
      .attr("stroke", "#333")
      .attr("stroke-width", 1)
      .on("click", (event, d) => {
        const clickedLocation = d.properties?.RA_NAME21?.trim();
        window.activeLocation = clickedLocation;
        window.updateLocationHeatmapByAge(window.activeAgeGroup || "All Ages");
        renderLocationSummary(clickedLocation);
      });

      window.updateLocationHeatmapByAge("All Ages");
      renderLocationSummary("All");

    window.setupTooltipHandlers(
      locationSvg.selectAll("path"),
      finesMap,
      d => d.properties?.RA_NAME21?.trim(),
      locationTooltip
    );
  });
  
}


//window.loadLocationMap = loadLocationMap;