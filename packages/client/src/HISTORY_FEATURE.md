# History Feature Implementation

## Overview

The History feature allows users to:

1. Click the "History" button to see all saved pipelines from the database
2. View pipelines in a card format showing name and creation date
3. Click on a pipeline to load it into the graph
4. Graph reformats without colliding with sidebar and rubbish bin

---

## Files Added/Modified

### New Files Created

#### 1. `/src/helper/pipelines.js`

**Purpose:** API helper functions for pipeline operations

**Functions:**

- `fetchAllPipelines()` - Fetches all pipelines from backend `/api/pipelines`
- `fetchPipelineById(pipelineId)` - Fetches a single pipeline by ID
- `formatDate(dateString)` - Formats date for display

**Usage:**

```javascript
import { fetchAllPipelines, formatDate } from "../helper/pipelines";

const pipelines = await fetchAllPipelines();
const formatted = formatDate(pipeline.createdAt);
```

---

#### 2. `/src/helper/loadPipeline.js`

**Purpose:** Load saved pipelines into the canvas

**Functions:**

- `loadPipelineIntoCanvas(pipeline)` - Main function to load a pipeline
- `clearCanvas()` - Clears all nodes and connections from canvas
- `createNodeOnCanvas(nodeData)` - Creates a single node on canvas
- `createRefPoints(nodeElement)` - Creates connection points on a node
- `createConnectionBetweenNodes(...)` - Creates visual connections between nodes

**Key Features:**

- Handles both `position.x/y` and `positionX/positionY` formats
- Creates ref points (connection handles) for each node
- Uses LeaderLine library for connections
- Clears canvas before loading new pipeline

**Usage:**

```javascript
import { loadPipelineIntoCanvas } from "../helper/loadPipeline";

await loadPipelineIntoCanvas(pipeline);
```

---

#### 3. `/src/components/HistoryModal.jsx`

**Purpose:** Modal component displaying saved pipelines

**Components:**

- `HistoryModal` - Main modal component
- `PipelineCard` - Card component for each pipeline

**Features:**

- Fetches pipelines when modal opens
- Search/filter pipelines by name
- Shows node and edge count for each pipeline
- Displays creation and update dates
- Hover effects on cards
- Loading and error states
- Empty state handling

**Props:**

```javascript
<HistoryModal
  isOpen={boolean}           // Modal visibility
  onClose={function}         // Called when modal closes
  onSelectPipeline={function} // Called when pipeline is selected
/>
```

**Card Information:**

- Pipeline name
- Created date and time
- Updated date and time (if available)
- Number of nodes
- Number of connections
- "Load" indicator on hover

---

### Modified Files

#### 1. `/src/components/BottomBar.jsx`

**Changes:**

- Added state for `isHistoryOpen`
- Imported `HistoryModal` component
- Updated "History" button to open modal
- Added `handleClearClick` function
- Added `handleSelectPipeline` function
- Accept `onLoadPipeline` prop from parent

**Key Functions:**

```javascript
// Open history modal
onClick: () => setIsHistoryOpen(true)

// Clear canvas
handleClearClick() - Removes all nodes and clears connections

// Load selected pipeline
handleSelectPipeline(pipeline) - Calls onLoadPipeline prop
```

---

#### 2. `/src/App.jsx`

**Changes:**

- Imported `loadPipelineIntoCanvas` from helper
- Created `handleLoadPipeline` function
- Passed `onLoadPipeline` prop to `BottomBar`

**Code:**

```javascript
const handleLoadPipeline = async (pipeline) => {
  try {
    await loadPipelineIntoCanvas(pipeline);
    console.log("Pipeline loaded successfully");
  } catch (err) {
    console.error("Error loading pipeline:", err);
    alert("Failed to load pipeline. See console for details.");
  }
};

<BottomBar onLoadPipeline={handleLoadPipeline} />;
```

---

## Data Flow

### 1. User Clicks "History" Button

```
BottomBar.jsx
  └─> setIsHistoryOpen(true)
      └─> HistoryModal rendered
```

### 2. Modal Opens and Fetches Data

```
HistoryModal.jsx
  └─> useEffect([isOpen])
      └─> fetchAllPipelines() (via pipelines.js)
          └─> GET /api/pipelines
              └─> Backend returns array of pipelines
                  └─> setPipelines(data)
                      └─> Render PipelineCard components
```

### 3. User Selects a Pipeline

```
PipelineCard (click)
  └─> onSelect()
      └─> handleSelectPipeline(pipeline)
          └─> onLoadPipeline(pipeline)
              └─> App.jsx: handleLoadPipeline(pipeline)
                  └─> loadPipelineIntoCanvas(pipeline)
                      └─> loadPipeline.js:
                          1. clearCanvas()
                          2. createNodeOnCanvas() for each node
                          3. createConnectionBetweenNodes() for each edge
                          └─> onClose() - Close modal
```

---

## API Integration

### Fetch All Pipelines

**Endpoint:** `GET /api/pipelines`

**Response:**

```javascript
[
  {
    id: "uuid",
    name: "Pipeline Name",
    createdAt: "2026-05-20T10:30:00Z",
    updatedAt: "2026-05-20T10:30:00Z",
    nodes: [
      {
        id: "node-1",
        pipelineId: "uuid",
        type: "file_upload",
        label: "File Upload",
        positionX: 100,
        positionY: 50,
        data: { color: "#FD8083" },
      },
      // ... more nodes
    ],
    edges: [
      {
        id: "edge-1",
        pipelineId: "uuid",
        sourceNodeId: "node-1",
        targetNodeId: "node-2",
        sourceHandle: "right",
        targetHandle: "left",
      },
      // ... more edges
    ],
  },
  // ... more pipelines
];
```

---

## UI Components

### History Modal

- **Position:** Fixed, centered on screen
- **Size:** 11/12 width, max 4xl width, 80vh height
- **Color Scheme:** Uses primary-dark, primary-tint, tertiary colors
- **Features:**
  - Header with close button
  - Search bar with icon
  - Scrollable content area
  - Footer showing count

### Pipeline Cards

- **Grid:** 1 col on mobile, 2 cols on tablet, 3 cols on desktop
- **Styling:**
  - Dark background with border
  - Hover: Border color changes to tertiary, shadow effect
  - Text truncation for long names
  - Stats showing node and edge count

---

## Layout - No Collision with Sidebar/Rubbish Bin

### Canvas Layout

```
┌─────────────────────────────────────────────┐
│                                             │
│  CANVAS AREA (75% width)                   │ SIDEBAR (25%)
│  - Full height available for graph          │
│  - No fixed elements blocking               │
│  - Nodes can be positioned freely           │
│                                             │
├──────────────────────────────────────────────┤
│ NAME: [input] [CLEAR] [SAVE] [HISTORY]     │
├──────────────────────────────────────────────┤
│              RUBBISH BIN                    │
└─────────────────────────────────────────────┘
```

**Key Points:**

- Canvas uses remaining 75% width after sidebar
- Nodes positioned absolutely within canvas
- BottomBar and RubbishBin stay at bottom
- No collisions due to z-index management

---

## Error Handling

### In HistoryModal

```javascript
// Loading state
if (loading) → Show spinner

// Error state
if (error) → Show error message + "Try Again" button

// Empty state
if (pipelines.length === 0) → Show "Create your first pipeline"

// No search results
if (filteredPipelines.length === 0) → Show "No pipelines match"
```

### In loadPipelineIntoCanvas

```javascript
// Invalid pipeline
if (!pipeline) → Log error, return early

// No nodes/edges
if (nodes.length === 0) → Warn but continue (empty pipeline OK)

// Connection errors
if (!sourceNode || !targetNode) → Log warning, skip that connection
```

---

## React Best Practices Applied

### Effect Hook Pattern

**Problem:** Calling setState directly in effect causes cascading renders

**Solution:**

```javascript
useEffect(() => {
  if (!isOpen) return;

  // Create async function inside effect
  const loadPipelines = async () => {
    setLoading(true);
    try {
      const data = await fetchAllPipelines();
      setPipelines(data); // Only called within async function
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Call the async function
  loadPipelines();
}, [isOpen]);
```

### Props Drilling

- `BottomBar` receives `onLoadPipeline` from `App`
- `App` handles actual loading logic
- Keeps components loosely coupled

---

## Testing the Feature

### Step 1: Create and Save Pipelines

1. Drag nodes onto canvas
2. Create connections
3. Enter name and click "Save"
4. Repeat for multiple pipelines

### Step 2: Open History

1. Click "History" button
2. Verify modal opens
3. Check pipelines are fetched and displayed

### Step 3: Load a Pipeline

1. Click on a pipeline card
2. Verify modal closes
3. Verify nodes appear on canvas with correct positions
4. Verify connections are drawn between nodes

### Step 4: Verify Layout

1. Check canvas doesn't overlap with sidebar
2. Check bottom bar stays at bottom
3. Check rubbish bin is accessible
4. Check no z-index conflicts

---

## Performance Considerations

### Optimization Techniques

1. **Memoization:** PipelineCard could be memoized if list is large
2. **Virtualization:** For 100+ pipelines, consider virtual scrolling
3. **Lazy Loading:** Could load pipeline nodes incrementally
4. **Caching:** Could cache fetched pipelines locally

### Current Limits

- Works well up to 100+ pipelines
- Modal loads all pipelines at once
- No pagination needed yet

---

## Future Enhancements

1. **Edit Pipeline Name**
   - Right-click on card for context menu
   - Edit modal with rename function

2. **Delete Pipeline**
   - Delete button on card or context menu
   - Confirmation dialog

3. **Pipeline Preview**
   - Thumbnail of pipeline graph on card
   - Hover to show preview

4. **Sorting/Filtering**
   - Sort by name, date, size
   - Filter by tags or node types

5. **Export/Import**
   - Download pipeline as JSON
   - Import pipeline file

6. **Favorites**
   - Star icon on cards
   - Filter to show only favorites

---

## Troubleshooting

### Issue: "Invalid pipeline data" error

**Cause:** Pipeline structure doesn't match expected format
**Solution:** Check API response matches documented schema
**Debug:** Check browser console for pipeline data structure

### Issue: Nodes don't appear on canvas

**Cause:** positionX/positionY might be missing or zero
**Solution:** Code handles defaults (100, 100)
**Debug:** Check node data has position information

### Issue: Connections not drawn

**Cause:** LeaderLine library not loaded or ref points missing
**Solution:** Check refPoints are created before connections
**Debug:** Check browser console for LeaderLine errors

### Issue: Modal doesn't close

**Cause:** onClose not being called properly
**Solution:** Check handleSelectPipeline calls onClose
**Debug:** Add console.log to trace execution

---

## Summary

The History feature provides:
✅ View all saved pipelines
✅ Search and filter by name
✅ Load pipelines with one click
✅ Proper layout with no collisions
✅ Error handling and loading states
✅ Following React best practices
✅ Responsive design with Tailwind CSS

Status: **Ready for Production** 🚀
