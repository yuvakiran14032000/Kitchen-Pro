/**
 * API Service Layer
 * Handles all HTTP requests to the Kitchen Pro PHP API
 * Update VITE_API_URL in .env to match your deployment
 */

const API_BASE = import.meta.env.VITE_API_URL || 'https://vatsinsoft.com/kitchenPro/api/endpoints';

class APIClient {
  // Clients
  static async getClients(companyId) {
    const res = await fetch(`${API_BASE}/clients.php?company_id=${companyId}`);
    return res.json();
  }

  static async createClient(companyId, data) {
    return this.post('clients.php', { ...data, company_id: companyId });
  }

  static async updateClient(companyId, clientId, data) {
    return this.put('clients.php', { ...data, client_id: clientId, company_id: companyId });
  }

  static async deleteClient(companyId, clientId) {
    return this.delete('clients.php', { client_id: clientId, company_id: companyId });
  }

  // Documents
  static async getDocuments(companyId) {
    const res = await fetch(`${API_BASE}/documents.php?company_id=${companyId}`);
    return res.json();
  }

  static async getDocument(companyId, documentId) {
    const res = await fetch(`${API_BASE}/documents.php?company_id=${companyId}&document_id=${documentId}`);
    return res.json();
  }

  static async createDocument(companyId, data) {
    return this.post('documents.php', { ...data, company_id: companyId });
  }

  static async updateDocument(companyId, documentId, data) {
    return this.put('documents.php', { ...data, document_id: documentId, company_id: companyId });
  }

  static async deleteDocument(companyId, documentId) {
    return this.delete('documents.php', { document_id: documentId, company_id: companyId });
  }

  // Zones
  static async getZones(documentId, companyId) {
    const res = await fetch(`${API_BASE}/zones.php?document_id=${documentId}&company_id=${companyId}`);
    return res.json();
  }

  static async createZone(companyId, data) {
    return this.post('zones.php', { ...data, company_id: companyId });
  }

  static async updateZone(companyId, zoneId, data) {
    return this.put('zones.php', { ...data, zone_id: zoneId, company_id: companyId });
  }

  static async deleteZone(companyId, zoneId) {
    return this.delete('zones.php', { zone_id: zoneId, company_id: companyId });
  }

  // Segments
  static async getSegments(zoneId, companyId) {
    const res = await fetch(`${API_BASE}/segments.php?zone_id=${zoneId}&company_id=${companyId}`);
    return res.json();
  }

  static async createSegment(companyId, data) {
    return this.post('segments.php', { ...data, company_id: companyId });
  }

  static async updateSegment(companyId, segmentId, data) {
    return this.put('segments.php', { ...data, segment_id: segmentId, company_id: companyId });
  }

  static async deleteSegment(companyId, segmentId) {
    return this.delete('segments.php', { segment_id: segmentId, company_id: companyId });
  }

  // Appliances
  static async getAppliances(documentId, companyId) {
    const res = await fetch(`${API_BASE}/appliances.php?document_id=${documentId}&company_id=${companyId}`);
    return res.json();
  }

  static async addAppliance(companyId, data) {
    return this.post('appliances.php', { ...data, company_id: companyId });
  }

  static async updateAppliance(companyId, applianceEntryId, data) {
    return this.put('appliances.php', { ...data, appliance_entry_id: applianceEntryId, company_id: companyId });
  }

  static async deleteAppliance(companyId, applianceEntryId) {
    return this.delete('appliances.php', { appliance_entry_id: applianceEntryId, company_id: companyId });
  }

  // Catalogs
  static async getCatalogs(companyId, type = null) {
    let url = `${API_BASE}/catalogs.php?company_id=${companyId}`;
    if (type) url += `&type=${type}`;
    const res = await fetch(url);
    return res.json();
  }

  // Helper methods
  static async post(endpoint, data) {
    const res = await fetch(`${API_BASE}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  }

  static async put(endpoint, data) {
    const res = await fetch(`${API_BASE}/${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  }

  static async delete(endpoint, data) {
    const res = await fetch(`${API_BASE}/${endpoint}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  }
}

export default APIClient;
