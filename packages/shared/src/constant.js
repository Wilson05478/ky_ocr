const newEnum = (descriptions) => {
  const result = {};
  Object.keys(descriptions).forEach((description) => {
    result[(result[description] = descriptions[description])] = description;
  });
  return Object.freeze(result);
};

const responseStatus = newEnum({
  success: 200,
  created: 201,
  bad_request: 400,
  not_found: 404,
  server_error: 500,
  service_unavailable: 503,
});

const nodeTypes = newEnum({
  file_upload: { inputs: [], outputs: ["PDF"] },
  image_upload: { inputs: [], outputs: ["Image"] },
  ocr: { inputs: ["Image", "PDF"], outputs: ["Text"] },
  summarize: { inputs: ["Text"], outputs: ["Text"] },
  email: { inputs: ["Text", "EmailAddress"], outputs: [] },
  image_resize: { inputs: ["Image"], outputs: ["Image"] },
  document_merger: { inputs: ["Text", "Document"], outputs: ["Document"] },
  human_review: { inputs: ["Text"], outputs: ["Text"] },
  text_correction: { inputs: ["Text"], outputs: ["Text"] },
});

module.exports = {
  responseStatus,
  nodeTypes,
};
