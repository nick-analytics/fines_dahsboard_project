// load-data

Promise.all([
  d3.csv("data/Dashboard_2_demographics_Jurisdiction.csv", d3.autoType),
  d3.csv("data/Dashboard_2_Demographics_location.csv", d3.autoType)
]).then(([jurisdictionDataRaw, locationDataRaw]) => {
  
  const jurisdictionData = jurisdictionDataRaw.map(d => ({
    jurisdiction: d.JURISDICTION,
    ageGroup: d.AGE_GROUP,
    detectionCategory: d.Detection_Category,
    fines: +d["Sum(FINES)"]
  }));

  const locationData = locationDataRaw.map(d => ({
    location: d.LOCATION,
    ageGroup: d.AGE_GROUP,
    detectionCategory: d["Detection category"],
    year: d.YEAR,
    fines: +d["Sum(FINES)"]
  }));

  
  window.jurisdictionData = jurisdictionData;
  window.locationData = locationData;

  
  if (typeof window.initJurisdictionMap === "function") {
    window.initJurisdictionMap();  
  }

  if (typeof window.initFilters === "function") {
    window.initFilters();
  }

  if (typeof window.renderJurisdictionHeatmap === "function") {
    window.renderJurisdictionHeatmap();
  }

  if (typeof window.renderLocationHeatmap === "function") {
    window.renderLocationHeatmap();
  }

  console.log("Data successfully loaded.");
});

window.loadStatesTopo = function () {
  return d3.json("Maps/states_topo.json");
};

window.loadLocationTopo = function () {
  return d3.json("Maps/location_topo.json");
};
