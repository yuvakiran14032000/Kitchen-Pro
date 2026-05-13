<?php

/**
 * API: Catalogs (Read-Only)
 * Endpoint: /kitchenPro/api/endpoints/catalogs.php
 */

require_once '../config/cors.php';
require_once '../config/db.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        $company_id = $_GET['company_id'] ?? null;
        $type = $_GET['type'] ?? null;

        if (!$company_id) sendError('company_id required', 400);

        if ($type === 'shapes' || !$type) {
            $sql = "SELECT * FROM shape_catalog WHERE company_id IS NULL OR company_id = ? ORDER BY sort_order";
            $shapes = fetchAll($sql, [$company_id]);
            if (!$type) {
                $shapes_list = $shapes;
            }
        }

        if ($type === 'carcass' || !$type) {
            $sql = "SELECT * FROM carcass_catalog WHERE company_id IS NULL OR company_id = ?";
            $carcass = fetchAll($sql, [$company_id]);
            if (!$type) {
                $carcass_list = $carcass;
            }
        }

        if ($type === 'finish' || !$type) {
            $sql = "SELECT * FROM finish_catalog WHERE company_id IS NULL OR company_id = ?";
            $finish = fetchAll($sql, [$company_id]);
            if (!$type) {
                $finish_list = $finish;
            }
        }

        if ($type === 'countertop' || !$type) {
            $sql = "SELECT * FROM countertop_catalog WHERE company_id IS NULL OR company_id = ?";
            $countertop = fetchAll($sql, [$company_id]);
            if (!$type) {
                $countertop_list = $countertop;
            }
        }

        if ($type === 'hardware' || !$type) {
            $sql = "SELECT * FROM hardware_catalog WHERE company_id IS NULL OR company_id = ?";
            $hardware = fetchAll($sql, [$company_id]);
            if (!$type) {
                $hardware_list = $hardware;
            }
        }

        if ($type === 'appliances' || !$type) {
            $sql = "SELECT * FROM appliance_catalog WHERE company_id IS NULL OR company_id = ?";
            $appliances = fetchAll($sql, [$company_id]);
            if (!$type) {
                $appliances_list = $appliances;
            }
        }

        if ($type) {
            // Return specific catalog
            switch ($type) {
                case 'shapes':
                    $response = $shapes;
                    break;
                case 'carcass':
                    $response = $carcass;
                    break;
                case 'finish':
                    $response = $finish;
                    break;
                case 'countertop':
                    $response = $countertop;
                    break;
                case 'hardware':
                    $response = $hardware;
                    break;
                case 'appliances':
                    $response = $appliances;
                    break;
                default:
                    sendError('Invalid catalog type', 400);
                    return;
            }
            sendResponse(['success' => true, 'data' => $response]);
        } else {
            // Return all catalogs
            sendResponse([
                'success' => true,
                'data' => [
                    'shapes' => $shapes_list,
                    'carcass' => $carcass_list,
                    'finish' => $finish_list,
                    'countertop' => $countertop_list,
                    'hardware' => $hardware_list,
                    'appliances' => $appliances_list,
                ]
            ]);
        }
    } else {
        sendError('Method not allowed. Use GET only', 405);
    }
} catch (Exception $e) {
    sendError('Error: ' . $e->getMessage(), 500);
}
