<?php

/**
 * API: Appliances/Extras CRUD
 * Endpoint: /kitchenPro/api/endpoints/appliances.php
 */

require_once '../config/cors.php';
require_once '../config/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = getJsonInput();

try {
    if ($method === 'GET') {
        // Get appliances for a document
        $document_id = $_GET['document_id'] ?? null;
        $company_id = $_GET['company_id'] ?? null;
        if (!$document_id || !$company_id) sendError('document_id and company_id required', 400);

        $sql = "SELECT * FROM doc_appliances WHERE document_id = ? AND company_id = ? ORDER BY sort_order";
        $apps = fetchAll($sql, [$document_id, $company_id]);
        sendResponse(['success' => true, 'data' => $apps]);
    } elseif ($method === 'POST') {
        // Create appliance entry
        $required = ['document_id', 'company_id', 'appliance_id', 'quantity'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [
            'document_id' => $input['document_id'],
            'appliance_id' => $input['appliance_id'],
            'description' => $input['description'] ?? null,
            'quantity' => $input['quantity'],
            'rate' => $input['rate'] ?? null,
            'total_amount' => $input['total_amount'] ?? 0,
            'sort_order' => $input['sort_order'] ?? 1,
        ];

        $id = insert('doc_appliances', $data, $input['company_id']);
        sendResponse(['success' => true, 'message' => 'Appliance added', 'appliance_entry_id' => $id], 201);
    } elseif ($method === 'PUT') {
        // Update appliance entry
        $required = ['appliance_entry_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [];
        if (isset($input['description'])) $data['description'] = $input['description'];
        if (isset($input['quantity'])) $data['quantity'] = $input['quantity'];
        if (isset($input['rate'])) $data['rate'] = $input['rate'];
        if (isset($input['total_amount'])) $data['total_amount'] = $input['total_amount'];
        if (isset($input['sort_order'])) $data['sort_order'] = $input['sort_order'];

        $affected = update('doc_appliances', $data, 'appliance_entry_id = ? AND company_id = ?', [$input['appliance_entry_id'], $input['company_id']]);
        if ($affected === 0) sendError('Appliance entry not found', 404);
        sendResponse(['success' => true, 'message' => 'Appliance updated']);
    } elseif ($method === 'DELETE') {
        // Delete appliance entry
        $required = ['appliance_entry_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $affected = delete('doc_appliances', 'appliance_entry_id = ? AND company_id = ?', [$input['appliance_entry_id'], $input['company_id']]);
        if ($affected === 0) sendError('Appliance entry not found', 404);
        sendResponse(['success' => true, 'message' => 'Appliance removed']);
    } else {
        sendError('Method not allowed', 405);
    }
} catch (Exception $e) {
    sendError('Error: ' . $e->getMessage(), 500);
}
