# Quick Start Guide - Human Review Exception Implementation

## What Changed?

Your validation engine now **strictly enforces the human_review exception**. Previously, cycles were allowed in both directions between human_review and text_correction. Now, **only unidirectional cycles from human_review to text_correction are allowed**.

---

## The Rule (Simplified)

✓ **ALLOWED:**

```
... → human_review → text_correction → ... (not back to file_upload)
```

✗ **NOT ALLOWED:**

- Any cycle without human_review
- Any cycle where text_correction initiates it (instead of human_review)
- Any cycle that loops back to file_upload (pipeline start)
- human_review → anything other than text_correction

---

## Files Changed

### Modified

- `src/validation/engine.js` - Core validation logic updated

### New Documentation

- `IMPLEMENTATION_GUIDE.md` - Detailed technical guide
- `EXAMPLES.md` - 8 visual examples
- `CHANGES.md` - What changed and why
- `engine.test.js` - Test suite with 8 test cases

---

## Testing Your Implementation

### 1. Run the Test Suite

```bash
cd /mnt/c/ky_ocr/packages/server
node src/validation/engine.test.js
```

**Expected Output:**

```
TEST 1: Valid cycle (human_review → text_correction) ... PASS ✓
TEST 2: Invalid cycle (human_review → human_review) ... PASS ✓
TEST 3: Invalid cycle (text_correction initiates) ... PASS ✓
TEST 4: Invalid cycle (loops to file_upload) ... PASS ✓
TEST 5: Generic cycle (no human_review) ... PASS ✓
TEST 6: Valid DAG (no cycles) ... PASS ✓
TEST 7: Invalid human_review → ocr ... PASS ✓
TEST 8: Valid complex cycle ... PASS ✓
```

### 2. Test with Your Frontend

1. Create a pipeline with a valid human_review cycle
2. Create a pipeline with an invalid cycle
3. Verify error messages are specific and helpful

### 3. Check Existing Pipelines

If you have existing pipelines in the database, test them:

1. Export/load a pipeline with cycles
2. Validate it with the new engine
3. Check if it passes or fails as expected

---

## Key Functions

### `extractCyclePath(cycleEnd, path)`

Extracts which nodes form a cycle.

```javascript
// Input: cycleEnd="summarize", path=["file_upload", "ocr", "summarize", "human_review"]
// Output: ["summarize", "human_review"]
```

### `validateHumanReviewException(cyclePath, backEdge, nodeMap)`

Validates if a cycle is allowed.

```javascript
// Returns: { isValid: true, error: null } OR { isValid: false, error: {...} }
```

### `validateNoCycles(nodes, edges)`

Main function - detects and validates cycles.

---

## Common Error Messages

### ✓ ALLOWED (No Error)

```javascript
{
  valid: true,
  errors: []
}
```

### ✗ REJECTED - Wrong Back-Edge Source

```javascript
{
  type: "CYCLE_EXCEPTION_VIOLATED",
  edgeId: "edge-123",
  nodeIds: ["ocr", "summarize"],
  message: "Cycle back-edge must originate from 'human_review' node, but originates from 'summarize' node"
}
```

### ✗ REJECTED - Wrong Back-Edge Target

```javascript
{
  type: "CYCLE_EXCEPTION_VIOLATED",
  edgeId: "edge-456",
  nodeIds: ["summarize", "human_review", "ocr"],
  message: "Cycle back-edge must loop to 'text_correction' node, but loops to 'ocr' node"
}
```

### ✗ REJECTED - Loops Back to Start

```javascript
{
  type: "CYCLE_EXCEPTION_VIOLATED",
  nodeIds: ["file_upload", "ocr", "human_review", "text_correction"],
  message: "Cycle from human_review cannot loop back to the pipeline start (file_upload node)"
}
```

---

## Visual Decision Tree

```
Is there a cycle?
  │
  ├─ YES
  │  └─ Is the back-edge FROM human_review?
  │      ├─ YES
  │      │  └─ Is the back-edge TO text_correction?
  │      │      ├─ YES
  │      │      │  └─ Does cycle contain file_upload?
  │      │      │      ├─ YES → ✗ REJECT (loops to start)
  │      │      │      └─ NO → ✓ ALLOW
  │      │      └─ NO → ✗ REJECT (wrong target)
  │      └─ NO → ✗ REJECT (wrong source)
  │
  └─ NO → ✓ ALLOW (no cycles)
```

---

## Integration with Frontend

The frontend receives error objects like:

```javascript
{
  type: "CYCLE_EXCEPTION_VIOLATED",
  edgeId: "edge-123",        // Turn this edge RED
  nodeIds: ["n1", "n2"],     // Highlight these nodes
  message: "..."             // Show this to user
}
```

Use this to:

1. **Highlight the problem edge in red**
2. **Highlight related nodes with warning color**
3. **Show the error message in a modal/toast**

---

## Before & After Examples

### Example 1: Bidirectional Cycle (Changed Behavior)

**Before:**

```
text_correction ↔ human_review

Both directions: ✓ ALLOWED
```

**After:**

```
human_review → text_correction        ✓ ALLOWED
text_correction → human_review        ✗ REJECTED
```

### Example 2: Error Messages (More Specific)

**Before:**

```
type: "CYCLE_DETECTED"
message: "Graph contains an illegal cycle"
```

**After:**

```
type: "CYCLE_EXCEPTION_VIOLATED"
edgeId: "edge-456"
nodeIds: ["ocr", "summarize"]
message: "Cycle back-edge must originate from 'human_review' node, but originates from 'summarize' node"
```

---

## FAQ

**Q: Do I need to update my database?**
A: No, the database is unchanged. Just the validation logic is stricter.

**Q: Will existing pipelines break?**
A: Only if they have cycles. DAGs (no cycles) will continue to work fine.

**Q: Can I have multiple human_review nodes?**
A: Yes! Each one can have its own feedback loop to text_correction.

**Q: What if I need text_correction to reject changes?**
A: Create an alternative path that doesn't form a cycle, or use a different node type.

**Q: Is the performance affected?**
A: No, still O(V+E). Slightly more memory for path tracking, negligible impact.

---

## Next Steps

1. ✅ Review the implementation in `engine.js`
2. ✅ Read `IMPLEMENTATION_GUIDE.md` for details
3. ✅ Check `EXAMPLES.md` for visual examples
4. ✅ Run `engine.test.js` to verify behavior
5. ✅ Test with your frontend
6. ✅ Check existing pipelines for compatibility
7. ✅ Update frontend error handling if needed

---

## Troubleshooting

### Tests are failing?

- Check that `engine.js` was properly updated
- Verify `nodeTypes` is imported from shared constants
- Look at the error message - it's specific about what's wrong

### Frontend not getting error details?

- Ensure backend returns `errors` array with all fields
- Check that `edgeId` and `nodeIds` are present
- Verify frontend code reads the error response correctly

### Pipelines that should be valid are being rejected?

- Check the cycle path - does it have `human_review → text_correction`?
- Verify it doesn't loop back to `file_upload`
- Run a specific test case to isolate the issue

---

## Success Criteria

✅ All 8 test cases pass
✅ Valid cycles allow human_review → text_correction patterns
✅ Invalid cycles are rejected with specific error messages
✅ Error messages include `edgeId` and `nodeIds` for UI highlighting
✅ No DAGs are rejected
✅ Existing valid pipelines continue to work

---

That's it! Your implementation is complete and ready to use. 🚀
