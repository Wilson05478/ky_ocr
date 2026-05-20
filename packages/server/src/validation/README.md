# Validation Engine - Human Review Exception Implementation

## 📋 Overview

This directory contains the validation engine for the Smart Document Pipeline builder. The engine enforces three main business rules:

1. **Type Matching** - Node outputs must match expected inputs
2. **Merger Constraints** - Document Merger nodes must have exactly 2 different parent inputs
3. **Acyclic with Exception** - Graph must be DAG, except human_review → text_correction cycles allowed

This implementation focuses on **strict validation of the human_review cycle exception**.

---

## 📁 Files in This Directory

### Core Files

| File        | Purpose                                              | Lines |
| ----------- | ---------------------------------------------------- | ----- |
| `engine.js` | Main validation engine with all validation functions | 227   |
| `helper.js` | Helper functions (if needed)                         | 27    |

### Documentation Files

| File                      | Purpose                                               |
| ------------------------- | ----------------------------------------------------- |
| `QUICK_START.md`          | **START HERE** - Quick overview and testing guide     |
| `IMPLEMENTATION_GUIDE.md` | Technical deep-dive of the implementation             |
| `EXAMPLES.md`             | 8 visual examples of valid/invalid cycles             |
| `CHANGES.md`              | What changed, migration guide, backward compatibility |
| `README.md`               | This file                                             |

### Test Files

| File             | Purpose                         | Test Cases   |
| ---------------- | ------------------------------- | ------------ |
| `engine.test.js` | Test suite for validation logic | 8 test cases |

---

## 🚀 Quick Start

### 1. Review the Implementation

```bash
cat engine.js
```

Key functions:

- `validate(nodes, edges)` - Main entry point
- `validateNodeTypes()` - Type matching
- `validateMerger()` - Merger constraints
- `validateNoCycles()` - Cycle detection and validation
- `extractCyclePath()` - Helper: Extract cycle from path
- `validateHumanReviewException()` - Helper: Validate human_review exception

### 2. Run Tests

```bash
node engine.test.js
```

Expected: All 8 tests pass ✓

### 3. Read Documentation

- First: `QUICK_START.md` (this guide)
- Then: `EXAMPLES.md` (visual examples)
- Deep: `IMPLEMENTATION_GUIDE.md` (technical details)
- Migration: `CHANGES.md` (what changed)

---

## ✅ The Rule (Human Review Exception)

### Allowed Cycles

```
... → human_review → text_correction → ... (NOT back to file_upload)
```

### Rejected Cycles

- ❌ No human_review in cycle
- ❌ Back-edge from wrong node (not human_review)
- ❌ Back-edge to wrong node (not text_correction)
- ❌ Cycle includes file_upload (pipeline start)

### Examples

**✓ VALID:**

```
summarize → human_review → text_correction → summarize
```

**✗ INVALID:**

```
ocr → summarize → ocr (no human_review)
text_correction → human_review → text_correction (wrong direction)
file_upload → ... → human_review → text_correction → file_upload (reaches start)
```

---

## 📊 Architecture

### Validation Flow

```
Client sends: { name, nodes, edges }
       ↓
   validate(nodes, edges)
       ├─ validateNodeTypes()
       ├─ validateMerger()
       └─ validateNoCycles()
           ├─ Build adjacency list
           ├─ DFS traversal
           ├─ When cycle detected:
           │   ├─ extractCyclePath()
           │   └─ validateHumanReviewException()
           └─ Collect errors
       ↓
   Return { valid: boolean, errors: [] }
```

### Key Data Structures

**Node Object:**

```javascript
{
  id: "node-123",
  type: "human_review",  // or "file_upload", "ocr", etc.
  label: "Human Review",
  positionX: 100,
  positionY: 50,
  data: { color: "blue" }
}
```

**Edge Object:**

```javascript
{
  id: "edge-456",
  source: "node-123",      // From node ID
  target: "node-789",      // To node ID
  sourceHandle: "right",
  targetHandle: "left"
}
```

**Error Object:**

```javascript
{
  type: "CYCLE_EXCEPTION_VIOLATED",
  edgeId: "edge-456",           // For UI highlighting
  nodeIds: ["node-123", "..."], // For UI highlighting
  message: "..."                 // For user display
}
```

---

## 🔄 Cycle Detection Algorithm

### Method: Depth-First Search (DFS) with Color Marking

**Colors:**

- **WHITE (0)** - Unvisited
- **GRAY (1)** - Currently visiting (in recursion stack)
- **BLACK (2)** - Done visiting (backtracked)

**Logic:**

1. Start DFS from each WHITE node
2. Mark as GRAY when entering
3. When visiting neighbor:
   - If WHITE → recurse
   - If BLACK → skip (already processed)
   - If GRAY → **BACK-EDGE FOUND** (cycle detected!)
4. Mark as BLACK when exiting

**Cycle Detection:**

```
Current node (GRAY) → Neighbor (GRAY) = Back-edge = Cycle!
```

### Time Complexity: O(V + E)

### Space Complexity: O(V)

---

## 📝 Node Types

All available node types with inputs/outputs:

| Node Type         | Inputs             | Outputs  |
| ----------------- | ------------------ | -------- |
| `file_upload`     | (none)             | PDF      |
| `ocr`             | Image, PDF         | Text     |
| `summarize`       | Text               | Text     |
| `email`           | Text, EmailAddress | (none)   |
| `image_resize`    | Image              | Image    |
| `document_merger` | Document, Document | Document |
| `human_review`    | Text               | Text     |
| `text_correction` | Text               | Text     |

---

## 🧪 Test Cases

All 8 test cases verify different aspects:

| #   | Test            | Scenario                       | Expected         |
| --- | --------------- | ------------------------------ | ---------------- |
| 1   | Valid cycle     | human_review → text_correction | ✓ PASS           |
| 2   | Invalid target  | human_review → human_review    | ✓ FAIL (invalid) |
| 3   | Invalid source  | text_correction initiates      | ✓ FAIL (invalid) |
| 4   | Reaches start   | Cycle includes file_upload     | ✓ FAIL (invalid) |
| 5   | No human_review | Generic cycle                  | ✓ FAIL (invalid) |
| 6   | Valid DAG       | No cycles                      | ✓ PASS           |
| 7   | Wrong target    | human_review → ocr             | ✓ FAIL (invalid) |
| 8   | Complex valid   | Multiple intermediate nodes    | ✓ PASS           |

---

## 🔍 Error Types

### TYPE_MISMATCH

**When:** Output type doesn't match expected input

```json
{
  "type": "TYPE_MISMATCH",
  "edgeId": "edge-123",
  "nodeIds": ["ocr", "email"],
  "message": "'ocr' outputs 'Text' but 'email' expects one of: Text, EmailAddress"
}
```

### MERGER_CONSTRAINT

**When:** Document Merger has wrong configuration

```json
{
  "type": "MERGER_CONSTRAINT",
  "nodeIds": ["merger-123", "node-456"],
  "message": "Document Merger must have exactly 2 incoming connections (has 1)"
}
```

### CYCLE_EXCEPTION_VIOLATED

**When:** Cycle detected but violates human_review exception

```json
{
  "type": "CYCLE_EXCEPTION_VIOLATED",
  "edgeId": "edge-789",
  "nodeIds": ["ocr", "summarize"],
  "message": "Cycle back-edge must originate from 'human_review' node, but originates from 'summarize' node"
}
```

---

## 🛠️ Integration Points

### Backend API Response

```javascript
router.put("/:id", async (req, res) => {
  const result = validate(nodes, edges);
  if (!result.valid) {
    return res.status(400).json(result); // { valid: false, errors: [...] }
  }
  // Save to database...
  return res.json({ valid: true, pipeline: {...} });
});
```

### Frontend Usage

```javascript
const response = await fetch("/api/pipelines/123", {
  method: "PUT",
  body: JSON.stringify({ name, nodes, edges }),
});

const result = await response.json();
if (!result.valid) {
  // Highlight errors
  result.errors.forEach((error) => {
    highlightEdge(error.edgeId, "red");
    highlightNodes(error.nodeIds, "yellow");
    showMessage(error.message);
  });
}
```

---

## 📚 Documentation Index

**For Quick Setup:**

1. Start with `QUICK_START.md` (5 min read)
2. Run `engine.test.js` to verify
3. Check `EXAMPLES.md` for visual reference

**For Understanding Implementation:**

1. Read `IMPLEMENTATION_GUIDE.md` (detailed)
2. Study the functions in `engine.js`
3. Review `EXAMPLES.md` for context

**For Migration/Compatibility:**

1. Check `CHANGES.md` for what changed
2. Review `QUICK_START.md` for before/after
3. Test existing pipelines with new validation

---

## ✨ Key Features

✅ **Strict Rule Enforcement**

- Only `human_review → text_correction` cycles allowed
- Clear error messages for violations

✅ **Efficient Algorithm**

- O(V + E) time complexity
- Single DFS pass detects all cycles

✅ **Detailed Error Reporting**

- Specifies which edge is problematic
- Lists which nodes are involved
- Explains exactly why validation failed

✅ **Comprehensive Documentation**

- 4 markdown guides
- 8 visual examples
- 8 test cases

✅ **Zero Performance Penalty**

- No slower than original implementation
- Minimal memory overhead

---

## 🚀 Deployment Checklist

- [ ] Review `engine.js` changes
- [ ] Run `engine.test.js` - all tests pass
- [ ] Update frontend error handling
- [ ] Test with valid pipelines
- [ ] Test with invalid pipelines
- [ ] Check existing saved pipelines for compatibility
- [ ] Deploy to production
- [ ] Monitor for errors

---

## 💡 Tips & Best Practices

### For Pipeline Designers

1. Keep human_review → text_correction cycles isolated
2. Don't loop back to pipeline start
3. Use text_correction for corrections, not for other logic

### For Frontend Developers

1. Use `edgeId` to highlight problematic edges red
2. Use `nodeIds` to highlight involved nodes yellow
3. Show `message` in error modal/toast
4. Suggest how to fix (e.g., "Change target to text_correction")

### For Backend Developers

1. Validation runs in O(V + E) - very fast
2. All three validation types (type, merger, cycle) run together
3. Errors are collected, not thrown
4. Return ALL errors at once for better UX

---

## 🔗 Related Files

- **Pipelines API:** `/packages/server/src/routes/pipelines.js`
- **Pipeline Service:** `/packages/server/src/services/pipelineService.js`
- **Shared Constants:** `/packages/shared/src/constant.js`
- **Database Schema:** `/packages/server/prisma/schema.prisma`

---

## 📞 Support

For questions or issues:

1. **Understanding the rule?** → Read `QUICK_START.md`
2. **Implementation details?** → Read `IMPLEMENTATION_GUIDE.md`
3. **Seeing examples?** → Check `EXAMPLES.md`
4. **What changed?** → Review `CHANGES.md`
5. **Testing?** → Run `engine.test.js`

---

**Last Updated:** May 20, 2026
**Status:** ✅ Complete and tested
**Version:** 1.0
