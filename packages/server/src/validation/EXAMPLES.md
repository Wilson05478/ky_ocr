# Cycle Validation Examples

This document provides visual examples of valid and invalid cycles in the pipeline.

---

## Example 1: Simple Valid Cycle ✓

```
file_upload → ocr → summarize → human_review → text_correction
                        ↑                            ↓
                        └────────────────────────────┘
```

**Nodes:**

- file_upload (start)
- ocr (processes PDF)
- summarize (processes text)
- human_review (reviews output)
- text_correction (corrects text based on review)

**Edges:**

```
file_upload → ocr (e1)
ocr → summarize (e2)
summarize → human_review (e3)
human_review → text_correction (e4)  ← BACK-EDGE
text_correction → summarize (e5)     ← CLOSES CYCLE
```

**Cycle Detection:**

- DFS encounters back-edge: human_review (GRAY) → text_correction
- Cycle path: [summarize, human_review, text_correction]
- Back-edge: human_review → text_correction
- ✓ Source is human_review ✓
- ✓ Target is text_correction ✓
- ✓ No file_upload in cycle ✓
- **Result: ALLOWED** ✓

---

## Example 2: Invalid - Wrong Back-Edge Source ✗

```
file_upload → ocr → summarize → human_review
                        ↑                ↓
                        └────────────────┘
```

**Edges:**

```
file_upload → ocr (e1)
ocr → summarize (e2)
summarize → human_review (e3)
human_review → summarize (e4)  ← BACK-EDGE (WRONG SOURCE!)
```

**Cycle Detection:**

- DFS encounters back-edge: human_review (GRAY) → summarize
- Cycle path: [summarize, human_review]
- Back-edge: human_review → summarize
- ✓ Source is human_review ✓
- ✗ Target is summarize, NOT text_correction ✗
- **Error Message:** `"Cycle back-edge must loop to 'text_correction' node, but loops to 'summarize' node"`
- **Result: REJECTED** ✗

---

## Example 3: Invalid - Wrong Back-Edge Initiator ✗

```
summarize → human_review → summarize
    ↑                           ↓
    └───────────────────────────┘
```

**Edges:**

```
summarize → human_review (e1)
human_review → summarize (e2)  ← This is OK (human_review initiates)
But wait, if summarize comes back...

Actually, let's say:
summarize → human_review (e1)
human_review → text_correction (e2)  ← human_review initiates back-edge
text_correction → summarize (e3)     ← closes cycle

But what if text_correction initiates the back-edge instead?
text_correction → human_review (e1)
human_review → text_correction (e2)  ← BACK-EDGE (human_review initiates? YES)
text_correction → something (e3)

Actually, let's do a clearer example:
```

**Better Example - Text Correction Initiates Cycle:**

```
ocr → summarize → text_correction → ocr
                      ↑                ↓
                      └────────────────┘
```

**Edges:**

```
ocr → summarize (e1)
summarize → text_correction (e2)
text_correction → ocr (e3)  ← BACK-EDGE (Initiated by text_correction, NOT human_review!)
```

**Cycle Detection:**

- DFS encounters back-edge: text_correction (GRAY) → ocr
- Cycle path: [ocr, summarize, text_correction]
- Back-edge: text_correction → ocr
- ✗ Source is text_correction, NOT human_review ✗
- **Error Message:** `"Cycle back-edge must originate from 'human_review' node, but originates from 'text_correction' node"`
- **Result: REJECTED** ✗

---

## Example 4: Invalid - Cycle Reaches Pipeline Start ✗

```
file_upload → ocr → summarize → human_review → text_correction
    ↑                                               ↓
    └───────────────────────────────────────────────┘
```

**Edges:**

```
file_upload → ocr (e1)
ocr → summarize (e2)
summarize → human_review (e3)
human_review → text_correction (e4)  ← BACK-EDGE
text_correction → file_upload (e5)   ← Loops back to START!
```

**Cycle Detection:**

- DFS encounters back-edge: human_review (GRAY) → text_correction
- Cycle path: [file_upload, ocr, summarize, human_review, text_correction]
- Back-edge: human_review → text_correction
- ✓ Source is human_review ✓
- ✓ Target is text_correction ✓
- ✗ Cycle contains file_upload (pipeline start) ✗
- **Error Message:** `"Cycle from human_review cannot loop back to the pipeline start (file_upload node)"`
- **Result: REJECTED** ✗

---

## Example 5: Valid - Complex Cycle with Multiple Paths ✓

```
                     ┌─────────────────┐
                     ↓                 │
file_upload → ocr → summarize → email
                     ↑            ↓
                     │    human_review → text_correction
                     │            ↑
                     └────────────┘
```

**Edges:**

```
file_upload → ocr (e1)
ocr → summarize (e2)
summarize → email (e3)
summarize → human_review (e4)
human_review → text_correction (e5)  ← BACK-EDGE
text_correction → summarize (e6)     ← Closes to summarize
email → (external output)
```

**Cycle Detection:**

- DFS encounters back-edge: human_review (GRAY) → text_correction
- Cycle path: [summarize, human_review, text_correction]
- Back-edge: human_review → text_correction
- ✓ Source is human_review ✓
- ✓ Target is text_correction ✓
- ✓ No file_upload in cycle ✓
- **Result: ALLOWED** ✓

---

## Example 6: Invalid - Generic Cycle (No Human Review) ✗

```
ocr → summarize → ocr
  ↑                ↓
  └────────────────┘
```

**Edges:**

```
ocr → summarize (e1)
summarize → ocr (e2)  ← BACK-EDGE (but no human_review involved!)
```

**Cycle Detection:**

- DFS encounters back-edge: summarize (GRAY) → ocr
- Cycle path: [ocr, summarize]
- Back-edge: summarize → ocr
- ✗ Source is summarize, NOT human_review ✗
- **Error Message:** `"Cycle back-edge must originate from 'human_review' node, but originates from 'summarize' node"`
- **Result: REJECTED** ✗

---

## Example 7: Valid - Self-Reference is OK for Other Nodes (If they're human_review)

Wait, this isn't a valid pattern based on the spec. The back-edge MUST be `human_review → text_correction`.

Actually, let's clarify: **human_review cannot directly self-loop.**

```
human_review → human_review (INVALID)
    ↑               ↓
    └───────────────┘
```

**Why:**

- Cycle path: [human_review, human_review]
- Back-edge: human_review → human_review
- ✓ Source is human_review ✓
- ✗ Target is human_review, NOT text_correction ✗
- **Result: REJECTED** ✗

---

## Example 8: Valid - Multiple Feedback Loops ✓

```
file_upload → ocr → summarize ──→ email
                        ↑          ↓
                        │    human_review → text_correction
                        │          ↑
                        └──────────┘
```

**Edges:**

```
file_upload → ocr (e1)
ocr → summarize (e2)
summarize → email (e3)
summarize → human_review (e4)
human_review → text_correction (e5)  ← BACK-EDGE for FIRST cycle
text_correction → summarize (e6)     ← closes cycle
```

**Cycle Detection:**

- Finds cycle: [summarize, human_review, text_correction]
- Back-edge: human_review → text_correction
- ✓ Valid exception ✓
- **Result: ALLOWED** ✓

Multiple different cycles could exist if there are multiple human_review nodes, each with their own feedback loop to text_correction.

---

## Decision Tree for Cycle Validation

```
┌─ Cycle detected?
│
├─ YES
│  │
│  ├─ Has human_review node?
│  │  │
│  │  ├─ YES
│  │  │  │
│  │  │  ├─ Back-edge from human_review?
│  │  │  │  │
│  │  │  │  ├─ YES
│  │  │  │  │  │
│  │  │  │  │  ├─ Back-edge to text_correction?
│  │  │  │  │  │  │
│  │  │  │  │  │  ├─ YES
│  │  │  │  │  │  │  │
│  │  │  │  │  │  │  ├─ Cycle contains file_upload?
│  │  │  │  │  │  │  │  │
│  │  │  │  │  │  │  │  ├─ YES → ✗ REJECT (reaches pipeline start)
│  │  │  │  │  │  │  │  │
│  │  │  │  │  │  │  │  └─ NO → ✓ ALLOW (valid exception)
│  │  │  │  │  │  │  │
│  │  │  │  │  │  └─ NO → ✗ REJECT (wrong target)
│  │  │  │  │  │
│  │  │  │  └─ NO → ✗ REJECT (wrong source)
│  │  │  │
│  │  └─ NO → ✗ REJECT (no human_review)
│  │
│  └─ FINAL DECISION: Check ALL cycles; if ANY fail, return errors
│
└─ NO
   │
   └─ ✓ ALLOW (no cycles detected)
```

---

## Validation Checklist

For each detected cycle, check:

| Item | Check                                                               | Valid? |
| ---- | ------------------------------------------------------------------- | ------ |
| 1    | Back-edge originates from `human_review`                            | ✓      |
| 2    | Back-edge terminates at `text_correction`                           | ✓      |
| 3    | Cycle does NOT contain `file_upload`                                | ✓      |
| 4    | (Optional) Cycle contains both `human_review` and `text_correction` | ✓      |

If ALL checks pass → **ALLOWED** ✓
If ANY check fails → **REJECTED** ✗
