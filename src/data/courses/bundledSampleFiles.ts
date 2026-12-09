export interface BundledSampleFileEntry {
  readonly id: string;
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly assetPath: string;
}

const BUNDLED_ENTRIES: ReadonlyArray<readonly [string, BundledSampleFileEntry]> = [
  [
    "cs101-file-ac8233f6",
    {
      "id": "cs101-file-ac8233f6",
      "name": "cs101-audio-only.mp4",
      "mimeType": "video/mp4",
      "sizeBytes": 83557,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-ac8233f6-cs101-audio-only.mp4"
    }
  ],
  [
    "cs101-file-ce98512c",
    {
      "id": "cs101-file-ce98512c",
      "name": "cs101-lecture-clip.m4v",
      "mimeType": "video/x-m4v",
      "sizeBytes": 135446,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-ce98512c-cs101-lecture-clip.m4v"
    }
  ],
  [
    "cs101-file-2ca08b3c",
    {
      "id": "cs101-file-2ca08b3c",
      "name": "cs101-lecture-clip.mov",
      "mimeType": "video/quicktime",
      "sizeBytes": 135509,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-2ca08b3c-cs101-lecture-clip.mov"
    }
  ],
  [
    "cs101-file-905053bc",
    {
      "id": "cs101-file-905053bc",
      "name": "cs101-lecture-clip.mp4",
      "mimeType": "video/mp4",
      "sizeBytes": 135458,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-905053bc-cs101-lecture-clip.mp4"
    }
  ],
  [
    "cs101-file-4404d94a",
    {
      "id": "cs101-file-4404d94a",
      "name": "cs101-lecture-clip.ogv",
      "mimeType": "video/ogg",
      "sizeBytes": 273773,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-4404d94a-cs101-lecture-clip.ogv"
    }
  ],
  [
    "cs101-file-f85c47f5",
    {
      "id": "cs101-file-f85c47f5",
      "name": "cs101-lecture-clip.webm",
      "mimeType": "video/webm",
      "sizeBytes": 311717,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-f85c47f5-cs101-lecture-clip.webm"
    }
  ],
  [
    "cs101-file-113b506c",
    {
      "id": "cs101-file-113b506c",
      "name": "cs101-sorting-melody.aac",
      "mimeType": "audio/aac",
      "sizeBytes": 83446,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-113b506c-cs101-sorting-melody.aac"
    }
  ],
  [
    "cs101-file-06f078cf",
    {
      "id": "cs101-file-06f078cf",
      "name": "cs101-sorting-melody.flac",
      "mimeType": "audio/flac",
      "sizeBytes": 190546,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-06f078cf-cs101-sorting-melody.flac"
    }
  ],
  [
    "cs101-file-c276943a",
    {
      "id": "cs101-file-c276943a",
      "name": "cs101-sorting-melody.m4a",
      "mimeType": "audio/mp4",
      "sizeBytes": 83537,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-c276943a-cs101-sorting-melody.m4a"
    }
  ],
  [
    "cs101-file-06f50e72",
    {
      "id": "cs101-file-06f50e72",
      "name": "cs101-sorting-melody.mp3",
      "mimeType": "audio/mpeg",
      "sizeBytes": 81024,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-06f50e72-cs101-sorting-melody.mp3"
    }
  ],
  [
    "cs101-file-1e05c7ec",
    {
      "id": "cs101-file-1e05c7ec",
      "name": "cs101-sorting-melody.oga",
      "mimeType": "audio/ogg",
      "sizeBytes": 31750,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-1e05c7ec-cs101-sorting-melody.oga"
    }
  ],
  [
    "cs101-file-834b00ab",
    {
      "id": "cs101-file-834b00ab",
      "name": "cs101-sorting-melody.ogg",
      "mimeType": "audio/ogg",
      "sizeBytes": 31750,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-834b00ab-cs101-sorting-melody.ogg"
    }
  ],
  [
    "cs101-file-bcc6625b",
    {
      "id": "cs101-file-bcc6625b",
      "name": "cs101-sorting-melody.opus",
      "mimeType": "audio/ogg",
      "sizeBytes": 63011,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-bcc6625b-cs101-sorting-melody.opus"
    }
  ],
  [
    "cs101-file-786eb92f",
    {
      "id": "cs101-file-786eb92f",
      "name": "cs101-sorting-melody.wav",
      "mimeType": "audio/wav",
      "sizeBytes": 960044,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-786eb92f-cs101-sorting-melody.wav"
    }
  ],
  [
    "cs101-file-df9cb9d2",
    {
      "id": "cs101-file-df9cb9d2",
      "name": "cs101-sorting-melody.weba",
      "mimeType": "audio/webm",
      "sizeBytes": 88160,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-df9cb9d2-cs101-sorting-melody.weba"
    }
  ],
  [
    "cs101-file-a7624bae",
    {
      "id": "cs101-file-a7624bae",
      "name": "cs101-bubble-sort-anim.gif",
      "mimeType": "image/gif",
      "sizeBytes": 16777,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-a7624bae-cs101-bubble-sort-anim.gif"
    }
  ],
  [
    "cs101-file-393b0870",
    {
      "id": "cs101-file-393b0870",
      "name": "cs101-dag-xss-probe.svg",
      "mimeType": "image/svg+xml",
      "sizeBytes": 2077,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-393b0870-cs101-dag-xss-probe.svg"
    }
  ],
  [
    "cs101-file-87b85b6c",
    {
      "id": "cs101-file-87b85b6c",
      "name": "cs101-hash-table.avif",
      "mimeType": "image/avif",
      "sizeBytes": 17859,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-87b85b6c-cs101-hash-table.avif"
    }
  ],
  [
    "cs101-file-a86d3b9b",
    {
      "id": "cs101-file-a86d3b9b",
      "name": "cs101-hash-table.bmp",
      "mimeType": "image/bmp",
      "sizeBytes": 432054,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-a86d3b9b-cs101-hash-table.bmp"
    }
  ],
  [
    "cs101-file-30bfb406",
    {
      "id": "cs101-file-30bfb406",
      "name": "cs101-hash-table.jpeg",
      "mimeType": "image/jpeg",
      "sizeBytes": 29267,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-30bfb406-cs101-hash-table.jpeg"
    }
  ],
  [
    "cs101-file-cfbed0dd",
    {
      "id": "cs101-file-cfbed0dd",
      "name": "cs101-hash-table.jpg",
      "mimeType": "image/jpeg",
      "sizeBytes": 31515,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-cfbed0dd-cs101-hash-table.jpg"
    }
  ],
  [
    "cs101-file-56ca2dc5",
    {
      "id": "cs101-file-56ca2dc5",
      "name": "cs101-hash-table.png",
      "mimeType": "image/png",
      "sizeBytes": 33551,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-56ca2dc5-cs101-hash-table.png"
    }
  ],
  [
    "cs101-file-a3053e84",
    {
      "id": "cs101-file-a3053e84",
      "name": "cs101-hash-table.webp",
      "mimeType": "image/webp",
      "sizeBytes": 15490,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-a3053e84-cs101-hash-table.webp"
    }
  ],
  [
    "cs101-file-b8320800",
    {
      "id": "cs101-file-b8320800",
      "name": "cs101-algorithms-guide.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 139196,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-b8320800-cs101-algorithms-guide.pdf"
    }
  ],
  [
    "cs101-file-f0161dd3",
    {
      "id": "cs101-file-f0161dd3",
      "name": "cs101-mini-textbook.epub",
      "mimeType": "application/epub+zip",
      "sizeBytes": 70580,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-f0161dd3-cs101-mini-textbook.epub"
    }
  ],
  [
    "cs101-file-e2a78420",
    {
      "id": "cs101-file-e2a78420",
      "name": "cs101-syllabus.docx",
      "mimeType": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "sizeBytes": 116406,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-e2a78420-cs101-syllabus.docx"
    }
  ],
  [
    "cs101-file-095e4280",
    {
      "id": "cs101-file-095e4280",
      "name": "cs101-lecture04-trees.pptx",
      "mimeType": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "sizeBytes": 97605,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-095e4280-cs101-lecture04-trees.pptx"
    }
  ],
  [
    "cs101-file-6092135e",
    {
      "id": "cs101-file-6092135e",
      "name": "cs101-gradebook-schedule.ods",
      "mimeType": "application/vnd.oasis.opendocument.spreadsheet",
      "sizeBytes": 4881,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-6092135e-cs101-gradebook-schedule.ods"
    }
  ],
  [
    "cs101-file-352f535c",
    {
      "id": "cs101-file-352f535c",
      "name": "cs101-gradebook-schedule.xlsx",
      "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "sizeBytes": 9572,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-352f535c-cs101-gradebook-schedule.xlsx"
    }
  ],
  [
    "cs101-file-ef5b49ca",
    {
      "id": "cs101-file-ef5b49ca",
      "name": "cs101-student-submissions.csv",
      "mimeType": "text/csv",
      "sizeBytes": 3611,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-ef5b49ca-cs101-student-submissions.csv"
    }
  ],
  [
    "cs101-file-4589c6ae",
    {
      "id": "cs101-file-4589c6ae",
      "name": "cs101-student-submissions.tsv",
      "mimeType": "text/tab-separated-values",
      "sizeBytes": 3561,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-4589c6ae-cs101-student-submissions.tsv"
    }
  ],
  [
    "cs101-file-cb0301e2",
    {
      "id": "cs101-file-cb0301e2",
      "name": "cs101-sorting-benchmark.ipynb",
      "mimeType": "application/x-ipynb+json",
      "sizeBytes": 125319,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-cb0301e2-cs101-sorting-benchmark.ipynb"
    }
  ],
  [
    "cs101-file-b10cd14e",
    {
      "id": "cs101-file-b10cd14e",
      "name": "cs101-study-guide.md",
      "mimeType": "text/markdown",
      "sizeBytes": 2598,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-b10cd14e-cs101-study-guide.md"
    }
  ],
  [
    "cs101-file-2e117ace",
    {
      "id": "cs101-file-2e117ace",
      "name": "README.md",
      "mimeType": "text/markdown",
      "sizeBytes": 5181,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-2e117ace-README.md"
    }
  ],
  [
    "cs101-file-e82c1b49",
    {
      "id": "cs101-file-e82c1b49",
      "name": "cs101-handout.htm",
      "mimeType": "text/html",
      "sizeBytes": 3917,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-e82c1b49-cs101-handout.htm"
    }
  ],
  [
    "cs101-file-f0facea7",
    {
      "id": "cs101-file-f0facea7",
      "name": "cs101-handout.html",
      "mimeType": "text/html",
      "sizeBytes": 3919,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-f0facea7-cs101-handout.html"
    }
  ],
  [
    "cs101-file-e8a31dd7",
    {
      "id": "cs101-file-e8a31dd7",
      "name": "autograder-config.yaml",
      "mimeType": "application/yaml",
      "sizeBytes": 363,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-e8a31dd7-autograder-config.yaml"
    }
  ],
  [
    "cs101-file-d88ed604",
    {
      "id": "cs101-file-d88ed604",
      "name": "autograder-run.log",
      "mimeType": "text/plain",
      "sizeBytes": 754,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-d88ed604-autograder-run.log"
    }
  ],
  [
    "cs101-file-c36504fd",
    {
      "id": "cs101-file-c36504fd",
      "name": "bfs.js",
      "mimeType": "text/javascript",
      "sizeBytes": 643,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-c36504fd-bfs.js"
    }
  ],
  [
    "cs101-file-7213fafa",
    {
      "id": "cs101-file-7213fafa",
      "name": "binary_search.rs",
      "mimeType": "text/x-rustsrc",
      "sizeBytes": 482,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-7213fafa-binary_search.rs"
    }
  ],
  [
    "cs101-file-3e6fb769",
    {
      "id": "cs101-file-3e6fb769",
      "name": "bst.hpp",
      "mimeType": "text/x-c++hdr",
      "sizeBytes": 417,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-3e6fb769-bst.hpp"
    }
  ],
  [
    "cs101-file-4e8943cf",
    {
      "id": "cs101-file-4e8943cf",
      "name": "ComplexityBadge.tsx",
      "mimeType": "text/tsx",
      "sizeBytes": 442,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-4e8943cf-ComplexityBadge.tsx"
    }
  ],
  [
    "cs101-file-50b4b0d7",
    {
      "id": "cs101-file-50b4b0d7",
      "name": "cs101-bench.toml",
      "mimeType": "application/toml",
      "sizeBytes": 308,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-50b4b0d7-cs101-bench.toml"
    }
  ],
  [
    "cs101-file-9eaeda1e",
    {
      "id": "cs101-file-9eaeda1e",
      "name": "cs101-course-catalog.json",
      "mimeType": "application/json",
      "sizeBytes": 1298,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-9eaeda1e-cs101-course-catalog.json"
    }
  ],
  [
    "cs101-file-b660d11a",
    {
      "id": "cs101-file-b660d11a",
      "name": "cs101-gradebook.sql",
      "mimeType": "application/sql",
      "sizeBytes": 772,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-b660d11a-cs101-gradebook.sql"
    }
  ],
  [
    "cs101-file-c52e6e84",
    {
      "id": "cs101-file-c52e6e84",
      "name": "cs101-syllabus-feed.xml",
      "mimeType": "application/xml",
      "sizeBytes": 934,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-c52e6e84-cs101-syllabus-feed.xml"
    }
  ],
  [
    "cs101-file-c0ecd9b4",
    {
      "id": "cs101-file-c0ecd9b4",
      "name": "dijkstra.py",
      "mimeType": "text/x-python",
      "sizeBytes": 793,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-c0ecd9b4-dijkstra.py"
    }
  ],
  [
    "cs101-file-e8bd50dc",
    {
      "id": "cs101-file-e8bd50dc",
      "name": "lecture03-amortized-notes.txt",
      "mimeType": "text/plain",
      "sizeBytes": 1839,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-e8bd50dc-lecture03-amortized-notes.txt"
    }
  ],
  [
    "cs101-file-a6ac0123",
    {
      "id": "cs101-file-a6ac0123",
      "name": "merge_sort.cpp",
      "mimeType": "text/x-c++src",
      "sizeBytes": 592,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-a6ac0123-merge_sort.cpp"
    }
  ],
  [
    "cs101-file-6baa288c",
    {
      "id": "cs101-file-6baa288c",
      "name": "min_heap.ts",
      "mimeType": "text/typescript",
      "sizeBytes": 1306,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-6baa288c-min_heap.ts"
    }
  ],
  [
    "cs101-file-a983f8ad",
    {
      "id": "cs101-file-a983f8ad",
      "name": "quicksort.go",
      "mimeType": "text/x-go",
      "sizeBytes": 473,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-a983f8ad-quicksort.go"
    }
  ],
  [
    "cs101-file-92e32b6d",
    {
      "id": "cs101-file-92e32b6d",
      "name": "ring_buffer.c",
      "mimeType": "text/x-csrc",
      "sizeBytes": 755,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-92e32b6d-ring_buffer.c"
    }
  ],
  [
    "cs101-file-a7a0cbcb",
    {
      "id": "cs101-file-a7a0cbcb",
      "name": "ring_buffer.h",
      "mimeType": "text/x-chdr",
      "sizeBytes": 416,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-a7a0cbcb-ring_buffer.h"
    }
  ],
  [
    "cs101-file-0f3426af",
    {
      "id": "cs101-file-0f3426af",
      "name": "TopologicalSort.cs",
      "mimeType": "text/x-csharp",
      "sizeBytes": 964,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-0f3426af-TopologicalSort.cs"
    }
  ],
  [
    "cs101-file-49ca1373",
    {
      "id": "cs101-file-49ca1373",
      "name": "TreeNodeView.jsx",
      "mimeType": "text/jsx",
      "sizeBytes": 469,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-49ca1373-TreeNodeView.jsx"
    }
  ],
  [
    "cs101-file-3ec6d642",
    {
      "id": "cs101-file-3ec6d642",
      "name": "UnionFind.java",
      "mimeType": "text/x-java-source",
      "sizeBytes": 829,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-3ec6d642-UnionFind.java"
    }
  ],
  [
    "cs101-file-ac03716d",
    {
      "id": "cs101-file-ac03716d",
      "name": "cs101-lab04-starter.zip",
      "mimeType": "application/zip",
      "sizeBytes": 310,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-ac03716d-cs101-lab04-starter.zip"
    }
  ],
  [
    "cs101-file-0c51ddc8",
    {
      "id": "cs101-file-0c51ddc8",
      "name": "cs101-lectures.m3u",
      "mimeType": "audio/x-mpegurl",
      "sizeBytes": 350,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-0c51ddc8-cs101-lectures.m3u"
    }
  ],
  [
    "cs101-file-678994d8",
    {
      "id": "cs101-file-678994d8",
      "name": "cs101-legacy-slides.ppt",
      "mimeType": "application/vnd.ms-powerpoint",
      "sizeBytes": 5632,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-678994d8-cs101-legacy-slides.ppt"
    }
  ],
  [
    "cs101-file-7de80e49",
    {
      "id": "cs101-file-7de80e49",
      "name": "cs101-legacy-syllabus.doc",
      "mimeType": "application/msword",
      "sizeBytes": 5632,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-7de80e49-cs101-legacy-syllabus.doc"
    }
  ],
  [
    "cs101-file-d8488525",
    {
      "id": "cs101-file-d8488525",
      "name": "cs101-notes.odt",
      "mimeType": "application/vnd.oasis.opendocument.text",
      "sizeBytes": 804,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-d8488525-cs101-notes.odt"
    }
  ],
  [
    "cs101-file-fc78426c",
    {
      "id": "cs101-file-fc78426c",
      "name": "cs101-policy.rtf",
      "mimeType": "application/rtf",
      "sizeBytes": 354,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-fc78426c-cs101-policy.rtf"
    }
  ],
  [
    "cs101-file-797d92a7",
    {
      "id": "cs101-file-797d92a7",
      "name": "cs101-slides.odp",
      "mimeType": "application/vnd.oasis.opendocument.presentation",
      "sizeBytes": 821,
      "assetPath": "sample-courses/native-viewer-showcase/files/cs101-file-797d92a7-cs101-slides.odp"
    }
  ]
];

export const BUNDLED_SAMPLE_FILES: ReadonlyMap<string, BundledSampleFileEntry> = new Map(
  BUNDLED_ENTRIES
);
