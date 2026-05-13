<?php

/**
 * CORS & Security Headers
 * Copy this file to: public_html/kitchenPro/config/cors.php
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

// Helper function to send JSON response
function sendResponse($data, $statusCode = 200)
{
    http_response_code($statusCode);
    echo json_encode($data);
    exit;
}

// Helper function to send error
function sendError($message, $statusCode = 400)
{
    sendResponse(['error' => $message], $statusCode);
}

// Helper function to validate required fields
function validateRequired($data, $fields)
{
    foreach ($fields as $field) {
        if (!isset($data[$field]) || $data[$field] === '') {
            return false;
        }
    }
    return true;
}

// Get JSON request body
function getJsonInput()
{
    return json_decode(file_get_contents('php://input'), true) ?? [];
}
