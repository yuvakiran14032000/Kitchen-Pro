<?php

/**
 * API: Segments/Runs CRUD
 * Endpoint: /kitchenPro/api/endpoints/segments.php
 */

require_once '../config/cors.php';
require_once '../config/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = getJsonInput();

try {
    if ($method === 'GET') {
        // Get segments for a zone
        $zone_id = $_GET['zone_id'] ?? null;
        $company_id = $_GET['company_id'] ?? null;
        if (!$zone_id || !$company_id) sendError('zone_id and company_id required', 400);

        $sql = "SELECT * FROM segments WHERE zone_id = ? AND company_id = ? ORDER BY sort_order";
        $segments = fetchAll($sql, [$zone_id, $company_id]);
        sendResponse(['success' => true, 'data' => $segments]);
    } elseif ($method === 'POST') {
        // Create segment
        $required = ['zone_id', 'document_id', 'company_id', 'segment_type'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [
            'zone_id' => $input['zone_id'],
            'document_id' => $input['document_id'],
            'segment_label' => $input['segment_label'] ?? 'Run ' . time(),
            'segment_type' => $input['segment_type'],
            'length_mm' => $input['length_mm'] ?? 3000,
            'direction_deg' => $input['direction_deg'] ?? 0,
            'carcass_id' => $input['carcass_id'] ?? 'bwp',
            'finish_id' => $input['finish_id'] ?? 'laminate',
            'counter_id' => $input['counter_id'] ?? 'granite',
            'hardware_id' => $input['hardware_id'] ?? 'premium',
            'module_width' => $input['module_width'] ?? 600,
            'custom_base_rate' => $input['custom_base_rate'] ?? null,
            'custom_wall_rate' => $input['custom_wall_rate'] ?? null,
            'custom_tall_rate' => $input['custom_tall_rate'] ?? null,
            'custom_counter_rate' => $input['custom_counter_rate'] ?? null,
            'base_amount' => $input['base_amount'] ?? 0,
            'wall_amount' => $input['wall_amount'] ?? 0,
            'tall_amount' => $input['tall_amount'] ?? 0,
            'counter_amount' => $input['counter_amount'] ?? 0,
            'subtotal' => $input['subtotal'] ?? 0,
            'sort_order' => $input['sort_order'] ?? 1,
            'notes' => $input['notes'] ?? null,
        ];

        $id = insert('segments', $data, $input['company_id']);
        sendResponse(['success' => true, 'message' => 'Segment created', 'segment_id' => $id], 201);
    } elseif ($method === 'PUT') {
        // Update segment
        $required = ['segment_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [];
        if (isset($input['segment_label'])) $data['segment_label'] = $input['segment_label'];
        if (isset($input['segment_type'])) $data['segment_type'] = $input['segment_type'];
        if (isset($input['length_mm'])) $data['length_mm'] = $input['length_mm'];
        if (isset($input['direction_deg'])) $data['direction_deg'] = $input['direction_deg'];
        if (isset($input['carcass_id'])) $data['carcass_id'] = $input['carcass_id'];
        if (isset($input['finish_id'])) $data['finish_id'] = $input['finish_id'];
        if (isset($input['counter_id'])) $data['counter_id'] = $input['counter_id'];
        if (isset($input['hardware_id'])) $data['hardware_id'] = $input['hardware_id'];
        if (isset($input['module_width'])) $data['module_width'] = $input['module_width'];
        if (isset($input['custom_base_rate'])) $data['custom_base_rate'] = $input['custom_base_rate'];
        if (isset($input['custom_wall_rate'])) $data['custom_wall_rate'] = $input['custom_wall_rate'];
        if (isset($input['custom_tall_rate'])) $data['custom_tall_rate'] = $input['custom_tall_rate'];
        if (isset($input['custom_counter_rate'])) $data['custom_counter_rate'] = $input['custom_counter_rate'];
        if (isset($input['base_amount'])) $data['base_amount'] = $input['base_amount'];
        if (isset($input['wall_amount'])) $data['wall_amount'] = $input['wall_amount'];
        if (isset($input['tall_amount'])) $data['tall_amount'] = $input['tall_amount'];
        if (isset($input['counter_amount'])) $data['counter_amount'] = $input['counter_amount'];
        if (isset($input['subtotal'])) $data['subtotal'] = $input['subtotal'];
        if (isset($input['sort_order'])) $data['sort_order'] = $input['sort_order'];
        if (isset($input['notes'])) $data['notes'] = $input['notes'];

        $affected = update('segments', $data, 'segment_id = ? AND company_id = ?', [$input['segment_id'], $input['company_id']]);
        if ($affected === 0) sendError('Segment not found', 404);
        sendResponse(['success' => true, 'message' => 'Segment updated']);
    } elseif ($method === 'DELETE') {
        // Delete segment
        $required = ['segment_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $affected = delete('segments', 'segment_id = ? AND company_id = ?', [$input['segment_id'], $input['company_id']]);
        if ($affected === 0) sendError('Segment not found', 404);
        sendResponse(['success' => true, 'message' => 'Segment deleted']);
    } else {
        sendError('Method not allowed', 405);
    }
} catch (Exception $e) {
    sendError('Error: ' . $e->getMessage(), 500);
}
