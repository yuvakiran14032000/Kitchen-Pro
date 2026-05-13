<?php

/**
 * API: Documents/Projects CRUD
 * Endpoint: /kitchenPro/api/endpoints/documents.php
 * Methods: GET, POST, PUT, DELETE
 */

require_once '../config/cors.php';
require_once '../config/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = getJsonInput();

try {
    if ($method === 'GET') {
        // Get all documents for a company or single document by ID
        $company_id = $_GET['company_id'] ?? null;
        $document_id = $_GET['document_id'] ?? null;

        if (!$company_id) sendError('company_id required', 400);

        if ($document_id) {
            // Get single document with full details (zones, segments, appliances)
            $sql = "SELECT * FROM documents WHERE document_id = ? AND company_id = ?";
            $doc = fetchOne($sql, [$document_id, $company_id]);
            if (!$doc) sendError('Document not found', 404);

            // Get zones
            $zones_sql = "SELECT * FROM kitchen_zones WHERE document_id = ? ORDER BY sort_order";
            $doc['zones'] = fetchAll($zones_sql, [$document_id]);

            // Get segments for each zone
            foreach ($doc['zones'] as &$zone) {
                $segs_sql = "SELECT * FROM segments WHERE zone_id = ? ORDER BY sort_order";
                $zone['segments'] = fetchAll($segs_sql, [$zone['zone_id']]);
            }

            // Get appliances
            $apps_sql = "SELECT * FROM doc_appliances WHERE document_id = ? ORDER BY sort_order";
            $doc['appliances'] = fetchAll($apps_sql, [$document_id]);

            sendResponse(['success' => true, 'data' => $doc]);
        } else {
            // Get all documents for company
            $sql = "SELECT d.*, c.client_name FROM documents d 
                    LEFT JOIN clients c ON d.client_id = c.client_id 
                    WHERE d.company_id = ? ORDER BY d.created_at DESC";
            $docs = fetchAll($sql, [$company_id]);
            sendResponse(['success' => true, 'data' => $docs]);
        }
    } elseif ($method === 'POST') {
        // Create new document
        $required = ['company_id', 'client_id', 'doc_number'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [
            'client_id' => intval($input['client_id']),
            'doc_number' => $input['doc_number'],
            'doc_type' => $input['doc_type'] ?? 'quotation',
            'title' => $input['title'] ?? 'Kitchen Quotation',
            'description' => $input['description'] ?? null,
            'notes' => $input['notes'] ?? null,
            'status' => $input['status'] ?? 'draft',
            'total_amount' => isset($input['total_amount']) ? floatval($input['total_amount']) : 0,
            'gst_amount' => isset($input['gst_amount']) ? floatval($input['gst_amount']) : 0,
            'grand_total' => isset($input['grand_total']) ? floatval($input['grand_total']) : 0,
            'currency' => $input['currency'] ?? 'INR',
            'created_by' => isset($input['created_by']) ? intval($input['created_by']) : null,
        ];

        try {
            $id = insert('documents', $data, intval($input['company_id']));
            sendResponse(['success' => true, 'message' => 'Document created', 'document_id' => $id], 201);
        } catch (Exception $e) {
            sendError('Error: ' . $e->getMessage(), 500);
        }
    } elseif ($method === 'PUT') {
        // Update document
        $required = ['document_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        $data = [];
        if (isset($input['title'])) $data['title'] = $input['title'];
        if (isset($input['description'])) $data['description'] = $input['description'];
        if (isset($input['status'])) $data['status'] = $input['status'];
        if (isset($input['notes'])) $data['notes'] = $input['notes'];
        if (isset($input['total_amount'])) $data['total_amount'] = floatval($input['total_amount']);
        if (isset($input['gst_amount'])) $data['gst_amount'] = floatval($input['gst_amount']);
        if (isset($input['grand_total'])) $data['grand_total'] = floatval($input['grand_total']);
        if (isset($input['currency'])) $data['currency'] = $input['currency'];

        try {
            $affected = update('documents', $data, 'document_id = ? AND company_id = ?', [intval($input['document_id']), intval($input['company_id'])]);
            if ($affected === 0) sendError('Document not found', 404);
            sendResponse(['success' => true, 'message' => 'Document updated', 'affected_rows' => $affected]);
        } catch (Exception $e) {
            sendError('Error: ' . $e->getMessage(), 500);
        }
    } elseif ($method === 'DELETE') {
        // Delete document (hard delete or soft - here we do soft)
        $required = ['document_id', 'company_id'];
        if (!validateRequired($input, $required)) sendError('Missing required fields', 400);

        // Delete associated data
        delete('kitchen_zones', 'document_id = ?', [$input['document_id']]);
        delete('segments', 'document_id = ?', [$input['document_id']]);
        delete('doc_appliances', 'document_id = ?', [$input['document_id']]);
        delete('documents', 'document_id = ? AND company_id = ?', [$input['document_id'], $input['company_id']]);

        sendResponse(['success' => true, 'message' => 'Document deleted']);
    } else {
        sendError('Method not allowed', 405);
    }
} catch (Exception $e) {
    sendError('Error: ' . $e->getMessage(), 500);
}
