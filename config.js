// BBI Fabrication 3D - settings. Nothing here is secret: these only say where the app lives.
window.FAB_CONFIG = {
  clientId: "b66fd631-8297-4547-b642-7b7800c94260",   // Entra app "BBI Fabrication 3D"
  tenantId: "b755f2ba-eaed-4cc0-ae97-060e07ee2b24",   // Blackbird Industries
  // SharePoint site that holds the list and the job models, as "<host>:/sites/<name>"
  site: "blackbirdindustries.sharepoint.com:/sites/BlackbirdIndustries",
  list: "BBI Fabrication",        // list with columns Title + Data (multiple lines of text): one row per mark of each section
  folder: "BBI Fabrication",      // folder in the site's Documents: jobs.json + one model file per job (m1227.json)
  refreshSeconds: 30              // how often it looks for other people's changes
};
