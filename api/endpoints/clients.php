<?php

/**
 * API: Clients CRUD
 * Endpoint: /kitchenPro/api/endpoints/clients.php
 * Methods: GET, POST, PUT, DELETE
 */

require_once '../config/cors.php';
require_once '../config/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = getJsonInput();

try {
    if ($method === 'GET') {
        // Get all clients for a company
        $company_id = $_GET['company_id'] ?? null;
        if (!$company_id) sendError('company_id required', 400);

        $sql = "SELECT * FROM clients WHERE company_id = ? AND is_active = 1 ORDER BY created_at DESC";
        $clients = fetchAll($sql, [$company_id]);
        sendResponse(['success' => true, 'data' => $clients]);
    } elseif ($method === 'POST') {
        // Create new client
        $required = ['company_id', 'client_name'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [
            'client_name' => $input['client_name'],
            'email' => $input['email'] ?? null,
            'phone' => $input['phone'] ?? null,
            'address' => $input['address'] ?? null,
            'city' => $input['city'] ?? null,
            'state' => $input['state'] ?? null,
            'pincode' => $input['pincode'] ?? null,
            'gst_number' => $input['gst_number'] ?? null,
            'client_type' => $input['client_type'] ?? 'residential',
        ];

        $id = insert('clients', $data, $input['company_id']);
        sendResponse(['success' => true, 'message' => 'Client created', 'client_id' => $id], 201);
    } elseif ($method === 'PUT') {
        // Update client
        $required = ['client_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [];
        if (isset($input['client_name'])) $data['client_name'] = $input['client_name'];
        if (isset($input['email'])) $data['email'] = $input['email'];
        if (isset($input['phone'])) $data['phone'] = $input['phone'];
        if (isset($input['address'])) $data['address'] = $input['address'];
        if (isset($input['city'])) $data['city'] = $input['city'];
        if (isset($input['state'])) $data['state'] = $input['state'];
        if (isset($input['pincode'])) $data['pincode'] = $input['pincode'];
        if (isset($input['gst_number'])) $data['gst_number'] = $input['gst_number'];
        if (isset($input['client_type'])) $data['client_type'] = $input['client_type'];

        $affected = update('clients', $data, 'client_id = ? AND company_id = ?', [$input['client_id'], $input['company_id']]);
        if ($affected === 0) sendError('Client not found or no changes', 400);
        sendResponse(['success' => true, 'message' => 'Client updated']);
    } elseif ($method === 'DELETE') {
        // Soft delete client
        $required = ['client_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $affected = update('clients', ['is_active' => 0], 'client_id = ? AND company_id = ?', [$input['client_id'], $input['company_id']]);
        if ($affected === 0) sendError('Client not found', 404);
        sendResponse(['success' => true, 'message' => 'Client deleted']);
    } else {
        sendError('Method not allowed', 405);
    }
} catch (Exception $e) {
    sendError('Error: ' . $e->getMessage(), 500);
}
