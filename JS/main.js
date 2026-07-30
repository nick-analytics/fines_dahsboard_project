// Helper: Get all selected values from a checkbox group
function getCheckedValues(groupId) {
  const checkboxes = document.querySelectorAll(`#${groupId} input[type='checkbox']`);
  const checked = Array.from(checkboxes)
    .filter(cb => cb.checked && cb.value !== 'all')
    .map(cb => cb.value);
  const allChecked = document.querySelector(`#${groupId} input[value='all']`).checked;
  return allChecked ? ['all'] : checked;
}

// new Handle dropdown toggle also closes it 
const dropdowns = document.querySelectorAll('.dropdown');
dropdowns.forEach(dropdown => {
  const toggle = dropdown.querySelector('.dropdown-toggle');
  toggle.addEventListener('click', (e) => {
    e.stopPropagation();  // prevent the document click listener (below) from immediately closing it
    // Close all other dropdowns
    dropdowns.forEach(d => {
      if (d !== dropdown) d.classList.remove('open');
    });
    // Toggle the one just clicked
    dropdown.classList.toggle('open');
  });
});



// Handle checkbox logic for 'All' options
function setupAllLogic(groupId) {
  const group = document.getElementById(groupId);
  if (!group) return;
  const checkboxes = group.querySelectorAll("input[type='checkbox']");
  const allCheckbox = group.querySelector("input[value='all']");

  checkboxes.forEach(cb => {
    cb.addEventListener('change', () => {
      if (cb.value === 'all' && cb.checked) {
        checkboxes.forEach(box => {
          if (box.value !== 'all') box.checked = false;
        });
      } else if (cb.value !== 'all' && cb.checked) {
        allCheckbox.checked = false;
      }
      applyFilters();
    });
  });
}

// Reset filters
const resetBtn = document.querySelector(".reset-btn");
if (resetBtn) {
  resetBtn.addEventListener("click", () => {
    ['jurisdiction-group', 'year-group', 'method-group'].forEach(groupId => {
      const checkboxes = document.querySelectorAll(`#${groupId} input[type='checkbox']`);
      checkboxes.forEach(cb => cb.checked = (cb.value === 'all'));
    });
    applyFilters();
  });
}


let allData = [];  

function applyFilters() {
  if (!allData || allData.length === 0) return;

  const selectedJurisdictions = getCheckedValues('jurisdiction-group');
  const selectedYears = getCheckedValues('year-group');
  const selectedMethods = getCheckedValues('method-group');

  const filtered = allData.filter(d => {
    const matchJurisdiction = selectedJurisdictions.includes('all') || selectedJurisdictions.includes(d.jurisdiction);
    const matchYear = selectedYears.includes('all') || selectedYears.includes(String(d.year));
    const matchMethod = selectedMethods.includes('all') || selectedMethods.includes(d.method);
    return matchJurisdiction && matchYear && matchMethod;
  });

  updateSummary(filtered);
  updateCharts(filtered);
}

function updateSummary(filteredData) {
  const total = filteredData.reduce((acc, curr) => acc + curr.count, 0);
  const summaryEl = document.querySelector('.summary-bar p');
  if (summaryEl) {
    summaryEl.innerHTML = `<strong>${total}</strong> Summary bar Dynamic`;
  }
}

function updateCharts(filteredData) {
  console.log("Update charts with:", filteredData);
  // Placeholder for D3 chart updates
}


const path = window.location.pathname;

if (path.includes("index.html") || path === "/" || path === "/index.html") {
  loadIndexData().then(data => {
    console.log("Index page data loaded:", data);
    allData = data;
    setupAllLogic('jurisdiction-group');
    setupAllLogic('year-group');
    setupAllLogic('method-group');
    applyFilters();
  });
}


function renderHeatMap(data) {
  console.log("Render heatmap with data:", data);
  // TODO: implement heatmap
}

function renderSummary(data) {
  console.log("Render summary with data:", data);
  // TODO: implement summary metrics for demographic view
}

window.activeMapType = "jurisdiction";
const jurisdictionBtn = document.getElementById("jurisdiction-btn");
const locationBtn = document.getElementById("location-btn");

const jurisdictionContainer = document.getElementById("jurisdiction-map-container");
const locationContainer = document.getElementById("location-map-container");

jurisdictionBtn.addEventListener("click", () => {
  window.activeMapType = "jurisdiction";
  jurisdictionContainer.classList.remove("hidden");
  locationContainer.classList.add("hidden");
  jurisdictionBtn.classList.add("active-map");
  locationBtn.classList.remove("active-map");

  window.activeJurisdiction = "All";
  window.activeAgeGroup = "All Ages";
  window.activeDetectionCategory = "All";
  window.activeLocation = null;

  const ageAll = document.querySelector("#age-buttons button:first-child");
  const detectAll = document.querySelector("#detection-filter button:first-child");
  if (ageAll) window.mapFilters.setActiveButton(ageAll, "#age-buttons button");
  if (detectAll) window.mapFilters.setActiveButton(detectAll, "#detection-filter button");

  
  d3.select(".summary-bar-demographics").html("");
  d3.select("#age-breakdown-bar").selectAll("*").remove();

  window.mapFilters.updateHeatmapByAge("All Ages");
  window.renderNationalSummary();
  document.getElementById("map-legend").style.display = "block";
  document.getElementById("location-legend").style.display = "none";
});

locationBtn.addEventListener("click", () => {
  window.activeMapType = "location";
  locationContainer.classList.remove("hidden");
  jurisdictionContainer.classList.add("hidden");
  locationBtn.classList.add("active-map");
  jurisdictionBtn.classList.remove("active-map");

  window.activeJurisdiction = "All";
  window.activeAgeGroup = "All Ages";
  window.activeDetectionCategory = "All";
  window.activeLocation = null;

  const ageAll = document.querySelector("#age-buttons button:first-child");
  const detectAll = document.querySelector("#detection-filter button:first-child");
  if (ageAll) window.mapFilters.setActiveButton(ageAll, "#age-buttons button");
  if (detectAll) window.mapFilters.setActiveButton(detectAll, "#detection-filter button");

  
  d3.select(".summary-bar-demographics").html("");
  d3.select("#age-breakdown-bar").selectAll("*").remove();

  if (!window.locationMapLoaded) {
    window.loadLocationMap(); 
    window.locationMapLoaded = true;
  } else {
    window.updateLocationHeatmapByAge("All Ages");
    window.renderLocationSummary(); 
    
  }
  document.getElementById("map-legend").style.display = "none";
  document.getElementById("location-legend").style.display = "block"; 
});

