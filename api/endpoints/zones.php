<?php

/**
 * API: Kitchen Zones CRUD
 * Endpoint: /kitchenPro/api/endpoints/zones.php
 */

require_once '../config/cors.php';
require_once '../config/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = getJsonInput();

try {
    if ($method === 'GET') {
        // Get zones for a document
        $document_id = $_GET['document_id'] ?? null;
        $company_id = $_GET['company_id'] ?? null;
        if (!$document_id || !$company_id) sendError('document_id and company_id required', 400);

        $sql = "SELECT * FROM kitchen_zones WHERE document_id = ? AND company_id = ? ORDER BY sort_order";
        $zones = fetchAll($sql, [$document_id, $company_id]);
        sendResponse(['success' => true, 'data' => $zones]);
    } elseif ($method === 'POST') {
        // Create zone
        $required = ['document_id', 'company_id', 'zone_name'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [
            'document_id' => $input['document_id'],
            'zone_name' => $input['zone_name'],
            'location' => $input['location'] ?? null,
            'shape_type' => $input['shape_type'] ?? 'l_shape',
            'sort_order' => $input['sort_order'] ?? 1,
            'notes' => $input['notes'] ?? null,
        ];

        $id = insert('kitchen_zones', $data, $input['company_id']);
        sendResponse(['success' => true, 'message' => 'Zone created', 'zone_id' => $id], 201);
    } elseif ($method === 'PUT') {
        // Update zone
        $required = ['zone_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [];
        if (isset($input['zone_name'])) $data['zone_name'] = $input['zone_name'];
        if (isset($input['location'])) $data['location'] = $input['location'];
        if (isset($input['shape_type'])) $data['shape_type'] = $input['shape_type'];
        if (isset($input['sort_order'])) $data['sort_order'] = $input['sort_order'];
        if (isset($input['notes'])) $data['notes'] = $input['notes'];

        $affected = update('kitchen_zones', $data, 'zone_id = ? AND company_id = ?', [$input['zone_id'], $input['company_id']]);
        if ($affected === 0) sendError('Zone not found', 404);
        sendResponse(['success' => true, 'message' => 'Zone updated']);
    } elseif ($method === 'DELETE') {
        // Delete zone
        $required = ['zone_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        delete('segments', 'zone_id = ?', [$input['zone_id']]);
        delete('kitchen_zones', 'zone_id = ? AND company_id = ?', [$input['zone_id'], $input['company_id']]);

        sendResponse(['success' => true, 'message' => 'Zone deleted']);
    } else {
        sendError('Method not allowed', 405);
    }
} catch (Exception $e) {
    sendError('Error: ' . $e->getMessage(), 500);
}
