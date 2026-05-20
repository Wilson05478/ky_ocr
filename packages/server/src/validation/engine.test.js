/**
 * Test cases for the validation engine
 * Tests the cycle detection and human_review exception validation
 */

const { validate } = require("./engine");

// Mock nodeTypes for testing (would come from shared constants)
const nodeTypes = {
  file_upload: { inputs: [], outputs: ["PDF"] },
  image_upload: { inputs: [], outputs: ["Image"] },
  ocr: { inputs: ["Image", "PDF"], outputs: ["Text"] },
  summarize: { inputs: ["Text"], outputs: ["Text"] },
  email: { inputs: ["Text", "EmailAddress"], outputs: [] },
  image_resize: { inputs: ["Image"], outputs: ["Image"] },
  document_merger: { inputs: ["Document", "Document"], outputs: ["Document"] },
  human_review: { inputs: ["Text"], outputs: ["Text"] },
  text_correction: { inputs: ["Text"], outputs: ["Text"] },
};

// Helper to create test nodes
function createNode(id, type, label) {
  return {
    id,
    type,
    label,
    positionX: 0,
    positionY: 0,
    data: {},
  };
}

// Helper to create test edges
function createEdge(id, source, target) {
  return {
    id,
    source,
    target,
    sourceHandle: "right",
    targetHandle: "left",
  };
}

console.log("=".repeat(80));
console.log("VALIDATION ENGINE TEST SUITE");
console.log("=".repeat(80));

// TEST 1: Valid cycle - human_review → text_correction
console.log("\n✓ TEST 1: Valid cycle (human_review → text_correction)");
const test1Nodes = [
  createNode("n1", "ocr", "OCR"),
  createNode("n2", "summarize", "Summarize"),
  createNode("n3", "human_review", "Human Review"),
  createNode("n4", "text_correction", "Text Correction"),
];
const test1Edges = [
  createEdge("e1", "n1", "n2"),
  createEdge("e2", "n2", "n3"),
  createEdge("e3", "n3", "n4"), // human_review → text_correction
  createEdge("e4", "n4", "n2"), // text_correction → summarize (back to main flow)
];
const test1Result = validate(test1Nodes, test1Edges);
console.log(
  `   Result: ${test1Result.valid ? "PASS ✓" : "FAIL ✗"}`,
  test1Result.valid ? "" : `\n   Errors: ${JSON.stringify(test1Result.errors)}`,
);

// TEST 2: Invalid cycle - human_review → human_review
console.log("\n✗ TEST 2: Invalid cycle (human_review → human_review)");
const test2Nodes = [
  createNode("n1", "ocr", "OCR"),
  createNode("n3", "human_review", "Human Review"),
];
const test2Edges = [
  createEdge("e1", "n1", "n3"),
  createEdge("e2", "n3", "n3"), // human_review → human_review (INVALID)
];
const test2Result = validate(test2Nodes, test2Edges);
console.log(
  `   Result: ${!test2Result.valid ? "PASS ✓" : "FAIL ✗"} (should be invalid)`,
  !test2Result.valid
    ? ""
    : `\n   No errors detected (should have caught cycle)`,
);
if (test2Result.errors.length > 0) {
  console.log(
    `   Error Type: ${test2Result.errors[0].type} - ${test2Result.errors[0].message}`,
  );
}

// TEST 3: Invalid cycle - text_correction initiates cycle (not human_review)
console.log(
  "\n✗ TEST 3: Invalid cycle (text_correction initiates, not human_review)",
);
const test3Nodes = [
  createNode("n1", "ocr", "OCR"),
  createNode("n2", "text_correction", "Text Correction"),
];
const test3Edges = [
  createEdge("e1", "n1", "n2"),
  createEdge("e2", "n2", "n1"), // text_correction → ocr (INVALID - should be human_review)
];
const test3Result = validate(test3Nodes, test3Edges);
console.log(
  `   Result: ${!test3Result.valid ? "PASS ✓" : "FAIL ✗"} (should be invalid)`,
  !test3Result.valid
    ? ""
    : `\n   No errors detected (should have caught cycle)`,
);
if (test3Result.errors.length > 0) {
  console.log(
    `   Error Type: ${test3Result.errors[0].type} - ${test3Result.errors[0].message}`,
  );
}

// TEST 4: Invalid cycle - loops back to file_upload (pipeline start)
console.log(
  "\n✗ TEST 4: Invalid cycle (loops back to file_upload - pipeline start)",
);
const test4Nodes = [
  createNode("n1", "file_upload", "File Upload"),
  createNode("n2", "ocr", "OCR"),
  createNode("n3", "human_review", "Human Review"),
  createNode("n4", "text_correction", "Text Correction"),
];
const test4Edges = [
  createEdge("e1", "n1", "n2"),
  createEdge("e2", "n2", "n3"),
  createEdge("e3", "n3", "n4"),
  createEdge("e4", "n4", "n1"), // human_review indirectly loops back to file_upload (INVALID)
];
const test4Result = validate(test4Nodes, test4Edges);
console.log(
  `   Result: ${!test4Result.valid ? "PASS ✓" : "FAIL ✗"} (should be invalid)`,
  !test4Result.valid
    ? ""
    : `\n   No errors detected (should have caught cycle to start)`,
);
if (test4Result.errors.length > 0) {
  console.log(
    `   Error Type: ${test4Result.errors[0].type} - ${test4Result.errors[0].message}`,
  );
}

// TEST 5: Generic cycle - no human_review involved
console.log("\n✗ TEST 5: Generic cycle (no human_review involved)");
const test5Nodes = [
  createNode("n1", "ocr", "OCR"),
  createNode("n2", "summarize", "Summarize"),
];
const test5Edges = [
  createEdge("e1", "n1", "n2"),
  createEdge("e2", "n2", "n1"), // summarize → ocr (INVALID - no human_review)
];
const test5Result = validate(test5Nodes, test5Edges);
console.log(
  `   Result: ${!test5Result.valid ? "PASS ✓" : "FAIL ✗"} (should be invalid)`,
  !test5Result.valid
    ? ""
    : `\n   No errors detected (should have caught cycle)`,
);
if (test5Result.errors.length > 0) {
  console.log(
    `   Error Type: ${test5Result.errors[0].type} - ${test5Result.errors[0].message}`,
  );
}

// TEST 6: Valid DAG - no cycles
console.log("\n✓ TEST 6: Valid DAG (no cycles)");
const test6Nodes = [
  createNode("n1", "file_upload", "File Upload"),
  createNode("n2", "ocr", "OCR"),
  createNode("n3", "summarize", "Summarize"),
];
const test6Edges = [createEdge("e1", "n1", "n2"), createEdge("e2", "n2", "n3")];
const test6Result = validate(test6Nodes, test6Edges);
console.log(
  `   Result: ${test6Result.valid ? "PASS ✓" : "FAIL ✗"}`,
  test6Result.valid ? "" : `\n   Errors: ${JSON.stringify(test6Result.errors)}`,
);

// TEST 7: Invalid - human_review → ocr (not text_correction)
console.log(
  "\n✗ TEST 7: Invalid cycle (human_review loops to ocr, not text_correction)",
);
const test7Nodes = [
  createNode("n1", "ocr", "OCR"),
  createNode("n2", "summarize", "Summarize"),
  createNode("n3", "human_review", "Human Review"),
];
const test7Edges = [
  createEdge("e1", "n1", "n2"),
  createEdge("e2", "n2", "n3"),
  createEdge("e3", "n3", "n1"), // human_review → ocr (INVALID - should be text_correction)
];
const test7Result = validate(test7Nodes, test7Edges);
console.log(
  `   Result: ${!test7Result.valid ? "PASS ✓" : "FAIL ✗"} (should be invalid)`,
  !test7Result.valid
    ? ""
    : `\n   No errors detected (should have caught invalid target)`,
);
if (test7Result.errors.length > 0) {
  console.log(
    `   Error Type: ${test7Result.errors[0].type} - ${test7Result.errors[0].message}`,
  );
}

// TEST 8: Valid - Complex valid cycle with intermediate nodes
console.log(
  "\n✓ TEST 8: Valid cycle (human_review → text_correction with intermediate nodes)",
);
const test8Nodes = [
  createNode("n1", "file_upload", "File Upload"),
  createNode("n2", "ocr", "OCR"),
  createNode("n3", "summarize", "Summarize"),
  createNode("n4", "human_review", "Human Review"),
  createNode("n5", "text_correction", "Text Correction"),
];
const test8Edges = [
  createEdge("e1", "n1", "n2"),
  createEdge("e2", "n2", "n3"),
  createEdge("e3", "n3", "n4"),
  createEdge("e4", "n4", "n5"), // human_review → text_correction
  createEdge("e5", "n5", "n3"), // back to summarize (not to file_upload)
];
const test8Result = validate(test8Nodes, test8Edges);
console.log(
  `   Result: ${test8Result.valid ? "PASS ✓" : "FAIL ✗"}`,
  test8Result.valid ? "" : `\n   Errors: ${JSON.stringify(test8Result.errors)}`,
);

// TEST 9: Invalid - OCR as start node (should be file_upload or image_upload)
console.log("\n✗ TEST 9: Invalid start node (OCR cannot be start node)");
const test9Nodes = [
  createNode("n1", "ocr", "OCR"), // ← Invalid start node!
  createNode("n2", "summarize", "Summarize"),
];
const test9Edges = [createEdge("e1", "n1", "n2")];
const test9Result = validate(test9Nodes, test9Edges);
console.log(
  `   Result: ${!test9Result.valid ? "PASS ✓" : "FAIL ✗"} (should be invalid)`,
  !test9Result.valid
    ? ""
    : `\n   No errors detected (should have caught invalid start node)`,
);
if (test9Result.errors.length > 0) {
  console.log(
    `   Error Type: ${test9Result.errors[0].type} - ${test9Result.errors[0].message}`,
  );
}

// TEST 10: Valid - image_upload as start node (new feature)
console.log("\n✓ TEST 10: Valid start node (image_upload as start)");
const test10Nodes = [
  createNode("n1", "image_upload", "Image Upload"),
  createNode("n2", "image_resize", "Image Resize"),
  createNode("n3", "ocr", "OCR"),
  createNode("n4", "summarize", "Summarize"),
];
const test10Edges = [
  createEdge("e1", "n1", "n2"),
  createEdge("e2", "n2", "n3"),
  createEdge("e3", "n3", "n4"),
];
const test10Result = validate(test10Nodes, test10Edges);
console.log(
  `   Result: ${test10Result.valid ? "PASS ✓" : "FAIL ✗"}`,
  test10Result.valid
    ? ""
    : `\n   Errors: ${JSON.stringify(test10Result.errors)}`,
);

// TEST 11: Valid - Both file_upload and image_upload in same pipeline
console.log(
  "\n✓ TEST 11: Valid (both file_upload and image_upload as start nodes)",
);
const test11Nodes = [
  createNode("n1", "file_upload", "File Upload"),
  createNode("n2", "image_upload", "Image Upload"),
  createNode("n3", "ocr", "OCR (from file)"),
  createNode("n4", "image_resize", "Image Resize (from image)"),
];
const test11Edges = [
  createEdge("e1", "n1", "n3"),
  createEdge("e2", "n2", "n4"),
];
const test11Result = validate(test11Nodes, test11Edges);
console.log(
  `   Result: ${test11Result.valid ? "PASS ✓" : "FAIL ✗"}`,
  test11Result.valid
    ? ""
    : `\n   Errors: ${JSON.stringify(test11Result.errors)}`,
);

// TEST 12: Invalid - Summarize as start node (no inputs required exception)
console.log("\n✗ TEST 12: Invalid start node (Summarize requires input)");
const test12Nodes = [
  createNode("n1", "summarize", "Summarize"), // ← Invalid! Needs input
];
const test12Edges = [];
const test12Result = validate(test12Nodes, test12Edges);
console.log(
  `   Result: ${!test12Result.valid ? "PASS ✓" : "FAIL ✗"} (should be invalid)`,
  !test12Result.valid
    ? ""
    : `\n   No errors detected (should have caught invalid start node)`,
);
if (test12Result.errors.length > 0) {
  console.log(
    `   Error Type: ${test12Result.errors[0].type} - ${test12Result.errors[0].message}`,
  );
}

console.log("\n" + "=".repeat(80));
console.log("TEST SUITE COMPLETE");
console.log("=".repeat(80));
