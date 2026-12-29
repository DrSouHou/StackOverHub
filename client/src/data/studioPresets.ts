import type { StudioFile, StudioLanguageMode } from '../types';

export interface StudioPreset {
  id: string;
  mode: StudioLanguageMode;
  title: string;
  description: string;
  files: Omit<StudioFile, 'id'>[];
  activeFileName: string;
  stdin?: string;
}

export const STUDIO_PRESETS: Record<StudioLanguageMode, StudioPreset[]> = {
  PYTHON: [
    {
      id: 'py-skill-eval',
      mode: 'PYTHON',
      title: '1. Skill Evaluation (stdin)',
      description: 'Reads candidate name and scores, calculates average & verdict',
      activeFileName: 'main.py',
      stdin: `Ada Lovelace\n92 88 96 94`,
      files: [
        {
          name: 'main.py',
          language: 'python',
          isDefault: true,
          content: `# StackOverHub Studio — Preset 1: Skill Evaluation (Python 3)
# Reads candidate name and space-separated scores from Standard Input (stdin)

learner_name = input().strip()
raw_scores = input().strip()

scores = [int(token) for token in raw_scores.split()]
average = sum(scores) / len(scores)
verdict = "CERTIFIED" if average >= 85 else "IN PROGRESS"

print("=== StackOverHub Skill Evaluation (Python 3) ===")
print(f"Candidate : {learner_name}")
print(f"Scores    : {scores}")
print(f"Min / Max : {min(scores)} / {max(scores)}")
print(f"Average   : {average:.2f} / 100")
print(f"Verdict   : {verdict}")
`,
        },
      ],
    },
    {
      id: 'py-binary-search',
      mode: 'PYTHON',
      title: '2. Binary Search & Sorting (stdin)',
      description: 'Reads an array + target value and prints sorted index & search steps',
      activeFileName: 'main.py',
      stdin: `42 15 8 23 4 16 99 31\n23`,
      files: [
        {
          name: 'main.py',
          language: 'python',
          isDefault: true,
          content: `# StackOverHub Studio — Preset 2: Binary Search & Sorting (Python 3)
# Line 1: space-separated integers | Line 2: target value to locate

raw_items = [int(x) for x in input().split()]
target = int(input().strip())

arr = sorted(raw_items)
print("=== Binary Search & Sorting Trace ===")
print(f"Sorted Array : {arr}")
print(f"Target Value : {target}")

low, high = 0, len(arr) - 1
steps = 0
found_index = -1

while low <= high:
    steps += 1
    mid = (low + high) // 2
    print(f"  Step {steps}: [low={low}, mid={mid}, high={high}] -> arr[{mid}] = {arr[mid]}")
    if arr[mid] == target:
        found_index = mid
        break
    elif arr[mid] < target:
        low = mid + 1
    else:
        high = mid - 1

if found_index != -1:
    print(f"Result       : Found {target} at sorted index {found_index} in {steps} step(s).")
else:
    print(f"Result       : {target} not present after {steps} step(s).")
`,
        },
      ],
    },
    {
      id: 'py-freq-stats',
      mode: 'PYTHON',
      title: '3. Frequency & Statistics Analyzer (stdin)',
      description: 'Parses text tokens and numeric samples to output summary metrics',
      activeFileName: 'main.py',
      stdin: `python rust python cpp python c rust\n12 18 12 25 30 18 12 40`,
      files: [
        {
          name: 'main.py',
          language: 'python',
          isDefault: true,
          content: `# StackOverHub Studio — Preset 3: Frequency & Statistics Analyzer (Python 3)
# Line 1: language/text tokens | Line 2: numeric observations

words = input().strip().lower().split()
numbers = sorted([float(x) for x in input().strip().split()])

freq = {}
for w in words:
    freq[w] = freq.get(w, 0) + 1

top_word = max(freq, key=freq.get)
n = len(numbers)
mean = sum(numbers) / n
median = (numbers[n // 2 - 1] + numbers[n // 2]) / 2 if n % 2 == 0 else numbers[n // 2]

print("=== Frequency & Statistical Summary ===")
print(f"Total Tokens  : {len(words)} ({len(freq)} unique)")
print(f"Top Token     : '{top_word}' ({freq[top_word]} occurrences)")
print(f"Frequencies   : {freq}")
print(f"Sorted Values : {numbers}")
print(f"Mean / Median : {mean:.2f} / {median:.2f}")
print(f"Range Span    : {numbers[-1] - numbers[0]:.2f} (min={numbers[0]}, max={numbers[-1]})")
`,
        },
      ],
    },
  ],

  C: [
    {
      id: 'c-dynamic-stats',
      mode: 'C',
      title: '1. Dynamic Array & Stats (stdin)',
      description: 'Reads N integers using scanf and computes min, max, sum, and mean',
      activeFileName: 'main.c',
      stdin: `6\n48 92 17 64 85 30`,
      files: [
        {
          name: 'main.c',
          language: 'c',
          isDefault: true,
          content: `/* StackOverHub Studio — Preset 1: Dynamic Array & Stats (C / GCC) */
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 0;
    if (scanf("%d", &n) != 1 || n <= 0) {
        printf("Expected positive integer count N on line 1.\\n");
        return 1;
    }

    int *arr = (int *)malloc((size_t)n * sizeof(int));
    if (!arr) {
        return 1;
    }

    long sum = 0;
    int min_val = 0, max_val = 0;

    for (int i = 0; i < n; i++) {
        if (scanf("%d", &arr[i]) != 1) arr[i] = 0;
        sum += arr[i];
        if (i == 0 || arr[i] < min_val) min_val = arr[i];
        if (i == 0 || arr[i] > max_val) max_val = arr[i];
    }

    double mean = (double)sum / n;
    printf("=== C (GCC) Dynamic Array Statistics ===\\n");
    printf("Count (N) : %d\\n", n);
    printf("Min / Max : %d / %d\\n", min_val, max_val);
    printf("Total Sum : %ld\\n", sum);
    printf("Mean      : %.2f\\n", mean);

    free(arr);
    return 0;
}
`,
        },
      ],
    },
    {
      id: 'c-fib-factorial',
      mode: 'C',
      title: '2. Recursive Fibonacci & Factorial (stdin)',
      description: 'Reads N and prints Fibonacci sequence, N! factorial, and CPU timing',
      activeFileName: 'main.c',
      stdin: `10`,
      files: [
        {
          name: 'main.c',
          language: 'c',
          isDefault: true,
          content: `/* StackOverHub Studio — Preset 2: Recursive Fibonacci & Factorial (C / GCC) */
#include <stdio.h>
#include <time.h>

long long fibonacci(int n) {
    if (n <= 1) return n;
    return fibonacci(n - 1) + fibonacci(n - 2);
}

unsigned long long factorial(int n) {
    if (n <= 1) return 1ULL;
    return (unsigned long long)n * factorial(n - 1);
}

int main(void) {
    int n = 10;
    if (scanf("%d", &n) != 1 || n < 0) {
        printf("Please enter a non-negative integer N.\\n");
        return 1;
    }
    if (n > 20) n = 20;

    clock_t start = clock();
    printf("=== Recursive Fibonacci & Factorial (N = %d) ===\\n", n);
    printf("Sequence  : ");
    for (int i = 0; i <= n; i++) {
        printf("%lld%s", fibonacci(i), i == n ? "\\n" : " ");
    }

    unsigned long long fact = factorial(n);
    clock_t end = clock();
    double elapsed_ms = ((double)(end - start) * 1000.0) / CLOCKS_PER_SEC;

    printf("Fib(%d)   : %lld\\n", n, fibonacci(n));
    printf("%d!       : %llu\\n", n, fact);
    printf("CPU Time  : %.3f ms\\n", elapsed_ms);
    return 0;
}
`,
        },
      ],
    },
    {
      id: 'c-qsort-ranking',
      mode: 'C',
      title: '3. Struct Student Ranking (stdin)',
      description: 'Reads student records and sorts leaderboard descending using qsort',
      activeFileName: 'main.c',
      stdin: `4\nTuring 98\nDijkstra 91\nLiskov 96\nRitchie 94`,
      files: [
        {
          name: 'main.c',
          language: 'c',
          isDefault: true,
          content: `/* StackOverHub Studio — Preset 3: Struct Student Ranking with qsort (C / GCC) */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    char name[32];
    int score;
} Student;

int compare_students(const void *a, const void *b) {
    const Student *sa = (const Student *)a;
    const Student *sb = (const Student *)b;
    if (sb->score != sa->score) {
        return sb->score - sa->score;
    }
    return strcmp(sa->name, sb->name);
}

int main(void) {
    int count = 0;
    if (scanf("%d", &count) != 1 || count <= 0 || count > 50) {
        printf("Invalid student count.\\n");
        return 1;
    }

    Student roster[50];
    for (int i = 0; i < count; i++) {
        if (scanf("%31s %d", roster[i].name, &roster[i].score) != 2) {
            strcpy(roster[i].name, "Unknown");
            roster[i].score = 0;
        }
    }

    qsort(roster, (size_t)count, sizeof(Student), compare_students);

    printf("=== StackOverHub Student Ranking (qsort) ===\\n");
    for (int i = 0; i < count; i++) {
        printf("#%d  %-12s  %3d pts\\n", i + 1, roster[i].name, roster[i].score);
    }
    return 0;
}
`,
        },
      ],
    },
  ],

  CPP: [
    {
      id: 'cpp-stl-vector',
      mode: 'CPP',
      title: '1. STL Vector & Sort (stdin)',
      description: 'Reads elements into std::vector, sorts, and removes duplicates',
      activeFileName: 'main.cpp',
      stdin: `8\n42 17 42 8 99 17 23 8`,
      files: [
        {
          name: 'main.cpp',
          language: 'cpp',
          isDefault: true,
          content: `// StackOverHub Studio — Preset 1: STL Vector, Sort & Deduplicate (C++17)
#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>

int main() {
    int n = 0;
    if (!(std::cin >> n) || n <= 0) {
        std::cerr << "Expected positive element count N.\\n";
        return 1;
    }

    std::vector<int> items(n);
    for (int i = 0; i < n; ++i) {
        std::cin >> items[i];
    }

    std::sort(items.begin(), items.end());
    items.erase(std::unique(items.begin(), items.end()), items.end());

    int sum = std::accumulate(items.begin(), items.end(), 0);

    std::cout << "=== C++ STL Vector & Unique Sort ===\\n";
    std::cout << "Input Count  : " << n << "\\n";
    std::cout << "Unique Count : " << items.size() << "\\n";
    std::cout << "Sorted Items : ";
    for (size_t i = 0; i < items.size(); ++i) {
        std::cout << items[i] << (i + 1 == items.size() ? "\\n" : " ");
    }
    std::cout << "Unique Sum   : " << sum << "\\n";
    return 0;
}
`,
        },
      ],
    },
    {
      id: 'cpp-bfs-graph',
      mode: 'CPP',
      title: '2. BFS Shortest Path (stdin)',
      description: 'Reads graph edges and finds shortest path between nodes',
      activeFileName: 'main.cpp',
      stdin: `6 7\n0 1\n0 2\n1 3\n2 3\n2 4\n3 5\n4 5\n0 5`,
      files: [
        {
          name: 'main.cpp',
          language: 'cpp',
          isDefault: true,
          content: `// StackOverHub Studio — Preset 2: Graph BFS Shortest Path (C++17)
#include <iostream>
#include <vector>
#include <queue>
#include <algorithm>

int main() {
    int nodes = 0, edges = 0;
    if (!(std::cin >> nodes >> edges) || nodes <= 0) {
        std::cerr << "Expected: <nodes> <edges>\\n";
        return 1;
    }

    std::vector<std::vector<int>> adj(nodes);
    for (int i = 0; i < edges; ++i) {
        int u = 0, v = 0;
        std::cin >> u >> v;
        if (u >= 0 && u < nodes && v >= 0 && v < nodes) {
            adj[u].push_back(v);
            adj[v].push_back(u);
        }
    }

    int start = 0, target = nodes - 1;
    std::cin >> start >> target;

    std::vector<int> dist(nodes, -1), parent(nodes, -1);
    std::queue<int> q;
    dist[start] = 0;
    q.push(start);

    while (!q.empty()) {
        int u = q.front();
        q.pop();
        if (u == target) break;
        for (int next : adj[u]) {
            if (dist[next] == -1) {
                dist[next] = dist[u] + 1;
                parent[next] = u;
                q.push(next);
            }
        }
    }

    std::cout << "=== Graph BFS Shortest Path ===\\n";
    if (dist[target] == -1) {
        std::cout << "No path exists from " << start << " to " << target << "\\n";
    } else {
        std::vector<int> path;
        for (int cur = target; cur != -1; cur = parent[cur]) path.push_back(cur);
        std::reverse(path.begin(), path.end());

        std::cout << "Source -> Target : " << start << " -> " << target << "\\n";
        std::cout << "Hop Distance     : " << dist[target] << "\\n";
        std::cout << "Shortest Path    : ";
        for (size_t i = 0; i < path.size(); ++i) {
            std::cout << path[i] << (i + 1 == path.size() ? "\\n" : " -> ");
        }
    }
    return 0;
}
`,
        },
      ],
    },
    {
      id: 'cpp-oop-vector2d',
      mode: 'CPP',
      title: '3. OOP Class & Operator Demo (stdin)',
      description: 'Modern C++ class with constructors, methods, and operator overloading',
      activeFileName: 'main.cpp',
      stdin: `3.0 4.0\n1.5 2.5`,
      files: [
        {
          name: 'main.cpp',
          language: 'cpp',
          isDefault: true,
          content: `// StackOverHub Studio — Preset 3: OOP Class & Operator Overloading (C++17)
#include <iostream>
#include <iomanip>
#include <cmath>

class Vector2D {
private:
    double x_, y_;

public:
    Vector2D(double x = 0.0, double y = 0.0) : x_(x), y_(y) {}

    double magnitude() const {
        return std::sqrt(x_ * x_ + y_ * y_);
    }

    double dot(const Vector2D& other) const {
        return x_ * other.x_ + y_ * other.y_;
    }

    Vector2D operator+(const Vector2D& other) const {
        return Vector2D(x_ + other.x_, y_ + other.y_);
    }

    friend std::ostream& operator<<(std::ostream& os, const Vector2D& v) {
        os << "(" << v.x_ << ", " << v.y_ << ")";
        return os;
    }
};

int main() {
    double ax = 0, ay = 0, bx = 0, by = 0;
    if (!(std::cin >> ax >> ay >> bx >> by)) {
        std::cerr << "Expected two 2D vectors: ax ay bx by\\n";
        return 1;
    }

    Vector2D a(ax, ay);
    Vector2D b(bx, by);
    Vector2D sum = a + b;

    std::cout << std::fixed << std::setprecision(2);
    std::cout << "=== C++ OOP Vector2D & Operators ===\\n";
    std::cout << "Vector A    : " << a << " | |A| = " << a.magnitude() << "\\n";
    std::cout << "Vector B    : " << b << " | |B| = " << b.magnitude() << "\\n";
    std::cout << "A + B       : " << sum << "\\n";
    std::cout << "Dot(A, B)   : " << a.dot(b) << "\\n";
    return 0;
}
`,
        },
      ],
    },
  ],

  WEB: [
    {
      id: 'web-counter-card',
      mode: 'WEB',
      title: '1. Interactive Counter & Theme Card',
      description: 'Craftsman counter card with surface theme toggle and live console logs',
      activeFileName: 'app.js',
      files: [
        {
          name: 'index.html',
          language: 'html',
          isDefault: true,
          content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <link rel="stylesheet" href="styles.css">
  <title>StackOverHub Live Studio</title>
</head>
<body>
  <div class="card" id="main-card">
    <div class="top-row">
      <span class="badge">Craftsman Sandbox</span>
      <button id="btn-theme" class="btn-chip">Toggle Dark</button>
    </div>
    <h1 id="title">Interactive Counter</h1>
    <p class="desc">A sandboxed component running with strict cross-origin isolation.</p>
    
    <div class="counter-display">
      <span class="label">Count</span>
      <span id="counter-value" class="value">0</span>
    </div>

    <div class="actions">
      <button id="btn-dec" class="btn btn-secondary">- Decrement</button>
      <button id="btn-reset" class="btn btn-secondary">Reset</button>
      <button id="btn-inc" class="btn btn-primary">+ Increment</button>
    </div>

    <div id="status" class="status-indicator">Ready. Click a button to test console logs.</div>
  </div>

  <script src="app.js"></script>
</body>
</html>`,
        },
        {
          name: 'styles.css',
          language: 'css',
          isDefault: true,
          content: `/* Craftsman Editorial Palette */
* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background-color: #F0F0DB;
  color: #30364F;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  padding: 20px;
  transition: background-color 0.2s ease, color 0.2s ease;
}

body.dark-preview {
  background-color: #30364F;
  color: #F0F0DB;
}

.card {
  background: #E1D9BC;
  border: 1px solid #ACBAC4;
  border-radius: 6px;
  padding: 26px;
  max-width: 430px;
  width: 100%;
}

body.dark-preview .card {
  background: #383F5B;
  border-color: rgba(172, 186, 196, 0.35);
}

.top-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.badge {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: #30364F;
  color: #F0F0DB;
  padding: 3px 8px;
  border-radius: 4px;
}

.btn-chip {
  font-size: 11px;
  font-family: monospace;
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid #ACBAC4;
  background: #F0F0DB;
  color: #30364F;
  cursor: pointer;
}

h1 { font-size: 22px; font-weight: 700; margin-bottom: 6px; }
.desc { font-size: 13px; opacity: 0.8; line-height: 1.4; margin-bottom: 20px; }

.counter-display {
  background: #F0F0DB;
  border: 1px solid #ACBAC4;
  border-radius: 4px;
  padding: 14px;
  text-align: center;
  margin-bottom: 18px;
  color: #30364F;
}

.counter-display .label {
  display: block;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.65;
}

.counter-display .value {
  font-size: 40px;
  font-weight: 700;
  font-family: monospace;
}

.actions { display: flex; gap: 8px; margin-bottom: 14px; }

.btn {
  flex: 1;
  padding: 9px 12px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid #ACBAC4;
}

.btn-primary { background: #30364F; color: #F0F0DB; border-color: #30364F; }
.btn-secondary { background: #F0F0DB; color: #30364F; }

.status-indicator {
  font-size: 11px;
  font-family: monospace;
  color: #3B6E52;
  text-align: center;
  padding-top: 10px;
  border-top: 1px dashed #ACBAC4;
}
body.dark-preview .status-indicator { color: #E1D9BC; }`,
        },
        {
          name: 'app.js',
          language: 'javascript',
          isDefault: true,
          content: `// StackOverHub Studio — Preset 1: Interactive Counter & Theme Card
console.log('[Studio] Counter & Theme Card mounted.');

let count = 0;
let isDark = false;
const valEl = document.getElementById('counter-value');
const statusEl = document.getElementById('status');
const themeBtn = document.getElementById('btn-theme');

function updateDisplay() {
  valEl.textContent = count;
  statusEl.textContent = 'Count updated to: ' + count;
  console.info('[Counter] value =', count);
}

document.getElementById('btn-inc').addEventListener('click', () => {
  count++;
  updateDisplay();
});

document.getElementById('btn-dec').addEventListener('click', () => {
  count--;
  updateDisplay();
});

document.getElementById('btn-reset').addEventListener('click', () => {
  count = 0;
  updateDisplay();
  console.warn('[Counter] Reset to 0.');
});

themeBtn.addEventListener('click', () => {
  isDark = !isDark;
  document.body.classList.toggle('dark-preview', isDark);
  themeBtn.textContent = isDark ? 'Toggle Light' : 'Toggle Dark';
  console.log('[Theme] Switched preview to', isDark ? 'Dark' : 'Light');
});`,
        },
      ],
    },
    {
      id: 'web-todo-list',
      mode: 'WEB',
      title: '2. Live Todo List with Local State',
      description: 'Task board with add, complete, filter tabs, and live state logging',
      activeFileName: 'app.js',
      files: [
        {
          name: 'index.html',
          language: 'html',
          isDefault: true,
          content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <link rel="stylesheet" href="styles.css">
  <title>Milestone Todo Tracker</title>
</head>
<body>
  <div class="todo-shell">
    <header class="todo-header">
      <h2>Sprint Task Tracker</h2>
      <span id="summary-badge" class="badge">0 remaining</span>
    </header>

    <form id="todo-form" class="todo-form">
      <input id="todo-input" type="text" placeholder="Add an engineering task..." required />
      <button type="submit">Add</button>
    </form>

    <div class="filters">
      <button data-filter="all" class="filter-btn active">All</button>
      <button data-filter="active" class="filter-btn">Active</button>
      <button data-filter="done" class="filter-btn">Done</button>
    </div>

    <ul id="todo-list" class="todo-list"></ul>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
        },
        {
          name: 'styles.css',
          language: 'css',
          isDefault: true,
          content: `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #F0F0DB;
  color: #30364F;
  font-family: system-ui, -apple-system, sans-serif;
  padding: 24px;
  display: flex;
  justify-content: center;
}
.todo-shell {
  width: 100%;
  max-width: 440px;
  background: #E1D9BC;
  border: 1px solid #ACBAC4;
  border-radius: 6px;
  padding: 20px;
}
.todo-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
.todo-header h2 { font-size: 18px; }
.badge {
  font-family: monospace;
  font-size: 11px;
  background: #30364F;
  color: #F0F0DB;
  padding: 3px 8px;
  border-radius: 4px;
}
.todo-form { display: flex; gap: 6px; margin-bottom: 12px; }
.todo-form input {
  flex: 1;
  padding: 8px 10px;
  background: #F0F0DB;
  border: 1px solid #ACBAC4;
  border-radius: 4px;
  color: #30364F;
  font-size: 13px;
}
.todo-form button {
  padding: 8px 14px;
  background: #30364F;
  color: #F0F0DB;
  border: none;
  border-radius: 4px;
  font-weight: 600;
  cursor: pointer;
}
.filters { display: flex; gap: 6px; margin-bottom: 12px; }
.filter-btn {
  flex: 1;
  padding: 5px;
  font-size: 11px;
  font-family: monospace;
  background: #F0F0DB;
  border: 1px solid #ACBAC4;
  border-radius: 4px;
  color: #30364F;
  cursor: pointer;
}
.filter-btn.active { background: #30364F; color: #F0F0DB; }
.todo-list { list-style: none; display: flex; flex-direction: column; gap: 6px; }
.todo-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  background: #F0F0DB;
  border: 1px solid #ACBAC4;
  border-radius: 4px;
  font-size: 13px;
}
.todo-item.done span { text-decoration: line-through; opacity: 0.6; }
.del-btn {
  background: transparent;
  border: none;
  color: #9E3B3B;
  font-weight: bold;
  cursor: pointer;
}`,
        },
        {
          name: 'app.js',
          language: 'javascript',
          isDefault: true,
          content: `// StackOverHub Studio — Preset 2: Live Todo List with Local State
let filter = 'all';
let todos = [
  { id: 1, text: 'Design 1px craftsman card borders', done: true },
  { id: 2, text: 'Wire OnlineCompiler proxy route', done: false },
  { id: 3, text: 'Verify SHA-256 skill certificate', done: false },
];

const listEl = document.getElementById('todo-list');
const badgeEl = document.getElementById('summary-badge');

function render() {
  const remaining = todos.filter(t => !t.done).length;
  badgeEl.textContent = remaining + ' remaining';

  const visible = todos.filter(t =>
    filter === 'active' ? !t.done : filter === 'done' ? t.done : true
  );

  listEl.innerHTML = '';
  visible.forEach(item => {
    const li = document.createElement('li');
    li.className = 'todo-item' + (item.done ? ' done' : '');

    const label = document.createElement('span');
    label.textContent = (item.done ? '✓ ' : '○ ') + item.text;
    label.style.cursor = 'pointer';
    label.onclick = () => {
      item.done = !item.done;
      console.info('[Todo Toggled]', item.text, '-> done:', item.done);
      render();
    };

    const del = document.createElement('button');
    del.className = 'del-btn';
    del.textContent = '×';
    del.onclick = () => {
      todos = todos.filter(t => t.id !== item.id);
      console.warn('[Todo Removed]', item.text);
      render();
    };

    li.append(label, del);
    listEl.appendChild(li);
  });
}

document.getElementById('todo-form').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('todo-input');
  const text = input.value.trim();
  if (!text) return;
  todos.push({ id: Date.now(), text, done: false });
  input.value = '';
  console.log('[Todo Added]', text);
  render();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filter = btn.dataset.filter;
    render();
  });
});

render();`,
        },
      ],
    },
    {
      id: 'web-bento-grid',
      mode: 'WEB',
      title: '3. Responsive CSS Grid Layout Demo',
      description: 'Editorial Bento CSS Grid playground with live layout mode switcher',
      activeFileName: 'styles.css',
      files: [
        {
          name: 'index.html',
          language: 'html',
          isDefault: true,
          content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <link rel="stylesheet" href="styles.css">
  <title>Editorial Bento Grid</title>
</head>
<body>
  <div class="wrapper">
    <div class="toolbar">
      <strong>Editorial Bento Grid</strong>
      <div class="controls">
        <button data-mode="bento" class="active">Bento</button>
        <button data-mode="two-col">2-Col</button>
        <button data-mode="stack">Stack</button>
      </div>
    </div>

    <section id="grid" class="grid bento">
      <article class="tile span-2">
        <span class="tag">01 • Architecture</span>
        <h3>Zero-Trust RBAC</h3>
        <p>Server-verified role guards across all 5 workspaces.</p>
      </article>
      <article class="tile">
        <span class="tag">02 • Latency</span>
        <h3>42 ms</h3>
        <p>Sync sandboxed compile</p>
      </article>
      <article class="tile">
        <span class="tag">03 • Entities</span>
        <h3>21 Models</h3>
        <p>Prisma relational schema</p>
      </article>
      <article class="tile span-2">
        <span class="tag">04 • Credentials</span>
        <h3>SHA-256 Anchored</h3>
        <p>Verifiable competency diplomas backed by rubric evaluation.</p>
      </article>
    </section>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
        },
        {
          name: 'styles.css',
          language: 'css',
          isDefault: true,
          content: `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #F0F0DB;
  color: #30364F;
  font-family: system-ui, sans-serif;
  padding: 20px;
}
.wrapper { max-width: 520px; margin: 0 auto; }
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid #ACBAC4;
}
.controls { display: flex; gap: 6px; }
.controls button {
  padding: 4px 10px;
  font-size: 11px;
  font-family: monospace;
  background: #E1D9BC;
  border: 1px solid #ACBAC4;
  border-radius: 4px;
  color: #30364F;
  cursor: pointer;
}
.controls button.active { background: #30364F; color: #F0F0DB; }

.grid { display: grid; gap: 10px; }
.grid.bento { grid-template-columns: repeat(3, 1fr); }
.grid.bento .span-2 { grid-column: span 2; }
.grid.two-col { grid-template-columns: repeat(2, 1fr); }
.grid.stack { grid-template-columns: 1fr; }

.tile {
  background: #E1D9BC;
  border: 1px solid #ACBAC4;
  border-radius: 6px;
  padding: 14px;
  transition: transform 0.15s ease;
}
.tile:hover { transform: translateY(-2px); }
.tag {
  font-family: monospace;
  font-size: 10px;
  text-transform: uppercase;
  color: #3B6E52;
  font-weight: 700;
}
.tile h3 { font-size: 16px; margin: 6px 0 4px; }
.tile p { font-size: 12px; opacity: 0.8; line-height: 1.35; }`,
        },
        {
          name: 'app.js',
          language: 'javascript',
          isDefault: true,
          content: `// StackOverHub Studio — Preset 3: Responsive CSS Grid Layout Switcher
const grid = document.getElementById('grid');
const buttons = document.querySelectorAll('.controls button');

buttons.forEach(btn => {
  btn.addEventListener('click', () => {
    buttons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const mode = btn.dataset.mode;
    grid.className = 'grid ' + mode;
    console.info('[Grid Layout] Switched layout mode to:', mode);
  });
});

console.log('[Grid Demo] Ready. Try switching between Bento, 2-Col, and Stack.');`,
        },
      ],
    },
  ],

  JAVA: [
    {
      id: 'java-skill-eval',
      mode: 'JAVA',
      title: '1. Skill Evaluation (stdin)',
      description: 'Reads candidate name and scores with Scanner, prints average & verdict',
      activeFileName: 'Main.java',
      stdin: `Ada Lovelace\n92 88 96 94`,
      files: [
        {
          name: 'Main.java',
          language: 'java',
          isDefault: true,
          content: `// StackOverHub Studio — Java 25 (OpenJDK)
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.hasNextLine() ? sc.nextLine().trim() : "Learner";
        List<Integer> scores = new ArrayList<>();
        while (sc.hasNextInt()) {
            scores.add(sc.nextInt());
        }
        sc.close();

        if (scores.isEmpty()) {
            System.out.println("No scores provided.");
            return;
        }

        int min = Collections.min(scores);
        int max = Collections.max(scores);
        double avg = scores.stream().mapToInt(Integer::intValue).average().orElse(0.0);
        String verdict = avg >= 85.0 ? "CERTIFIED" : "IN PROGRESS";

        System.out.println("=== StackOverHub Skill Evaluation (Java 25) ===");
        System.out.println("Candidate : " + name);
        System.out.println("Scores    : " + scores);
        System.out.printf("Min / Max : %d / %d%n", min, max);
        System.out.printf("Average   : %.2f / 100%n", avg);
        System.out.println("Verdict   : " + verdict);
    }
}
`,
        },
      ],
    },
    {
      id: 'java-word-freq',
      mode: 'JAVA',
      title: '2. Word Frequency Map (stdin)',
      description: 'Counts word occurrences using TreeMap and prints sorted results',
      activeFileName: 'Main.java',
      stdin: `java spring java stream docker java docker api`,
      files: [
        {
          name: 'Main.java',
          language: 'java',
          isDefault: true,
          content: `// StackOverHub Studio — Java Word Frequency Counter
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        Map<String, Integer> freq = new TreeMap<>();
        while (sc.hasNext()) {
            String token = sc.next().toLowerCase().replaceAll("[^a-z0-9_-]", "");
            if (!token.isEmpty()) {
                freq.put(token, freq.getOrDefault(token, 0) + 1);
            }
        }
        sc.close();

        System.out.println("=== Word Frequency (Java 25) ===");
        freq.forEach((word, count) ->
            System.out.printf("  %-12s : %d%n", word, count)
        );
        System.out.println("Unique tokens : " + freq.size());
    }
}
`,
        },
      ],
    },
  ],

  CSHARP: [
    {
      id: 'cs-linq-stats',
      mode: 'CSHARP',
      title: '1. LINQ Score Analyzer (stdin)',
      description: 'Parses scores and computes min, max, average, and passing count via LINQ',
      activeFileName: 'Program.cs',
      stdin: `Grace Hopper\n95 81 88 74 99`,
      files: [
        {
          name: 'Program.cs',
          language: 'csharp',
          isDefault: true,
          content: `// StackOverHub Studio — C# (.NET 10)
using System;
using System.Linq;

class Program
{
    static void Main()
    {
        string name = Console.ReadLine()?.Trim() ?? "Learner";
        string raw = Console.ReadLine()?.Trim() ?? "";
        int[] scores = raw
            .Split(new[] { ' ', ',', '\\t' }, StringSplitOptions.RemoveEmptyEntries)
            .Select(int.Parse)
            .ToArray();

        if (scores.Length == 0)
        {
            Console.WriteLine("No scores provided.");
            return;
        }

        double avg = scores.Average();
        int passed = scores.Count(s => s >= 80);

        Console.WriteLine("=== StackOverHub Evaluation (C# / .NET 10) ===");
        Console.WriteLine($"Candidate : {name}");
        Console.WriteLine($"Scores    : [{string.Join(", ", scores)}]");
        Console.WriteLine($"Min / Max : {scores.Min()} / {scores.Max()}");
        Console.WriteLine($"Average   : {avg:F2} / 100");
        Console.WriteLine($"Passed    : {passed}/{scores.Length} (>= 80)");
    }
}
`,
        },
      ],
    },
    {
      id: 'cs-fib',
      mode: 'CSHARP',
      title: '2. Fibonacci Sequence (stdin)',
      description: 'Reads N and prints the first N Fibonacci numbers cleanly',
      activeFileName: 'Program.cs',
      stdin: `12`,
      files: [
        {
          name: 'Program.cs',
          language: 'csharp',
          isDefault: true,
          content: `// StackOverHub Studio — Fibonacci Sequence (C# / .NET 10)
using System;

class Program
{
    static void Main()
    {
        string? line = Console.ReadLine();
        if (!int.TryParse(line?.Trim(), out int n) || n <= 0)
            n = 10;

        long a = 0, b = 1;
        Console.WriteLine($"=== First {n} Fibonacci Numbers ===");
        for (int i = 0; i < n; i++)
        {
            Console.Write(i == 0 ? $"{a}" : $" {a}");
            (a, b) = (b, a + b);
        }
        Console.WriteLine();
    }
}
`,
        },
      ],
    },
  ],

  PHP: [
    {
      id: 'php-skill-eval',
      mode: 'PHP',
      title: '1. Skill Evaluation (stdin)',
      description: 'Reads name and scores from STDIN and outputs formatted report',
      activeFileName: 'main.php',
      stdin: `Linus Torvalds\n90 95 87 93`,
      files: [
        {
          name: 'main.php',
          language: 'php',
          isDefault: true,
          content: `<?php
// StackOverHub Studio — PHP 8.5
$name = trim(fgets(STDIN) ?: 'Learner');
$raw = trim(fgets(STDIN) ?: '');
$scores = array_map('intval', preg_split('/\\s+/', $raw, -1, PREG_SPLIT_NO_EMPTY));

if (count($scores) === 0) {
    echo "No scores provided.\\n";
    exit(1);
}

$avg = array_sum($scores) / count($scores);
$verdict = $avg >= 85 ? 'CERTIFIED' : 'IN PROGRESS';

echo "=== StackOverHub Evaluation (PHP 8.5) ===\\n";
echo "Candidate : {$name}\\n";
echo "Scores    : " . implode(', ', $scores) . "\\n";
echo "Min / Max : " . min($scores) . " / " . max($scores) . "\\n";
printf("Average   : %.2f / 100\\n", $avg);
echo "Verdict   : {$verdict}\\n";
`,
        },
      ],
    },
    {
      id: 'php-json-summary',
      mode: 'PHP',
      title: '2. JSON Task Summary (stdin)',
      description: 'Decodes a JSON array from stdin and summarizes statuses',
      activeFileName: 'main.php',
      stdin: `[{"title":"Auth","done":true},{"title":"Studio","done":true},{"title":"Deploy","done":false}]`,
      files: [
        {
          name: 'main.php',
          language: 'php',
          isDefault: true,
          content: `<?php
// StackOverHub Studio — PHP 8.5 JSON Processor
$raw = trim(stream_get_contents(STDIN));
$tasks = json_decode($raw, true);

if (!is_array($tasks)) {
    echo "Invalid JSON input.\\n";
    exit(1);
}

$done = count(array_filter($tasks, fn($t) => !empty($t['done'])));
$total = count($tasks);

echo "=== Project Tasks Summary ===\\n";
foreach ($tasks as $t) {
    $mark = !empty($t['done']) ? '[x]' : '[ ]';
    echo "  {$mark} {$t['title']}\\n";
}
echo "Progress: {$done}/{$total} completed\\n";
`,
        },
      ],
    },
  ],

  NODEJS: [
    {
      id: 'node-skill-eval',
      mode: 'NODEJS',
      title: '1. Skill Evaluation (stdin)',
      description: 'Reads stdin via fs.readFileSync(0) and prints statistics',
      activeFileName: 'main.js',
      stdin: `Margaret Hamilton\n98 94 91 97`,
      files: [
        {
          name: 'main.js',
          language: 'javascript',
          isDefault: true,
          content: `// StackOverHub Studio — JavaScript (Node.js 24)
const fs = require('fs');

const input = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
const name = (input[0] || 'Learner').trim();
const scores = (input[1] || '')
  .trim()
  .split(/\\s+/)
  .filter(Boolean)
  .map(Number);

if (scores.length === 0) {
  console.error('No scores provided.');
  process.exit(1);
}

const sum = scores.reduce((a, b) => a + b, 0);
const avg = sum / scores.length;
const verdict = avg >= 85 ? 'CERTIFIED' : 'IN PROGRESS';

console.log('=== StackOverHub Evaluation (Node.js 24) ===');
console.log(\`Candidate : \${name}\`);
console.log(\`Scores    : [\${scores.join(', ')}]\`);
console.log(\`Min / Max : \${Math.min(...scores)} / \${Math.max(...scores)}\`);
console.log(\`Average   : \${avg.toFixed(2)} / 100\`);
console.log(\`Verdict   : \${verdict}\`);
`,
        },
      ],
    },
    {
      id: 'node-group-by',
      mode: 'NODEJS',
      title: '2. Runtime Info & Array Stats',
      description: 'Prints Node.js 24 version and aggregates a dataset using Object.groupBy',
      activeFileName: 'main.js',
      stdin: ``,
      files: [
        {
          name: 'main.js',
          language: 'javascript',
          isDefault: true,
          content: `// StackOverHub Studio — Node.js 24 Modern JS Demo
const learners = [
  { name: 'Ada', track: 'AI', score: 96 },
  { name: 'Alan', track: 'Algorithms', score: 94 },
  { name: 'Grace', track: 'Systems', score: 92 },
  { name: 'Barbara', track: 'Systems', score: 95 },
];

console.log('Node.js Version:', process.version);
console.log('--- Leaderboard by Track ---');

const byTrack = Object.groupBy(learners, (l) => l.track);
for (const [track, members] of Object.entries(byTrack)) {
  const avg = members.reduce((acc, m) => acc + m.score, 0) / members.length;
  console.log(\`\${track.padEnd(12)} | count=\${members.length} | avg=\${avg.toFixed(1)}\`);
}
`,
        },
      ],
    },
  ],

  SQL: [
    {
      id: 'sql-courses-demo',
      mode: 'SQL',
      title: '1. Courses & Enrollments Schema',
      description: 'Creates tables, inserts sample records, and runs JOIN + GROUP BY queries',
      activeFileName: 'query.sql',
      stdin: '',
      files: [
        {
          name: 'query.sql',
          language: 'sql',
          isDefault: true,
          content: `-- StackOverHub Studio — SQL (SQLite 3 Ephemeral DB)
-- Note: stdin is not used by sqlite-3.

CREATE TABLE learners (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  track TEXT NOT NULL
);

CREATE TABLE enrollments (
  id INTEGER PRIMARY KEY,
  learner_id INTEGER REFERENCES learners(id),
  course_title TEXT NOT NULL,
  score INTEGER NOT NULL
);

INSERT INTO learners VALUES
  (1, 'Ada Lovelace', 'AI'),
  (2, 'Alan Turing', 'Algorithms'),
  (3, 'Grace Hopper', 'Systems');

INSERT INTO enrollments VALUES
  (1, 1, 'Neural Networks 101', 96),
  (2, 1, 'Python Mastery', 94),
  (3, 2, 'Graph Theory', 98),
  (4, 3, 'Compiler Design', 95),
  (5, 3, 'Distributed Systems', 91);

SELECT
  l.full_name,
  l.track,
  COUNT(e.id) AS courses_taken,
  ROUND(AVG(e.score), 2) AS avg_score
FROM learners l
JOIN enrollments e ON e.learner_id = l.id
GROUP BY l.id, l.full_name, l.track
ORDER BY avg_score DESC;
`,
        },
      ],
    },
    {
      id: 'sql-window-rank',
      mode: 'SQL',
      title: '2. Window Functions & Ranking',
      description: 'Demonstrates CTEs and RANK() window function in SQLite 3',
      activeFileName: 'query.sql',
      stdin: '',
      files: [
        {
          name: 'query.sql',
          language: 'sql',
          isDefault: true,
          content: `-- StackOverHub Studio — SQLite 3 Window Functions
CREATE TABLE submissions (
  id INTEGER PRIMARY KEY,
  student TEXT,
  domain TEXT,
  points INTEGER
);

INSERT INTO submissions (student, domain, points) VALUES
  ('Nadia', 'Web Dev', 92),
  ('Karim', 'Web Dev', 87),
  ('Sara', 'Databases', 95),
  ('Youssef', 'Databases', 89),
  ('Lina', 'AI', 97);

SELECT
  domain,
  student,
  points,
  RANK() OVER (PARTITION BY domain ORDER BY points DESC) AS domain_rank
FROM submissions
ORDER BY domain, domain_rank;
`,
        },
      ],
    },
  ],

  POWERSHELL: [
    {
      id: 'ps-skill-eval',
      mode: 'POWERSHELL',
      title: '1. Skill Evaluation (stdin)',
      description: 'Reads candidate name and scores from stdin in PowerShell 7.6 (pwsh)',
      activeFileName: 'script.ps1',
      stdin: `Ken Thompson\n88 94 91 96`,
      files: [
        {
          name: 'script.ps1',
          language: 'powershell',
          isDefault: true,
          content: `# StackOverHub Studio — PowerShell 7.6 (pwsh, Linux sandbox)
$rawInput = [Console]::In.ReadToEnd().Trim()
$lines = $rawInput -split "\\r?\\n"

$name = if ($lines.Length -gt 0 -and $lines[0]) { $lines[0].Trim() } else { 'Learner' }
$scoreTokens = if ($lines.Length -gt 1) { $lines[1].Trim() -split '\\s+' } else { @() }
$scores = $scoreTokens | Where-Object { $_ -ne '' } | ForEach-Object { [int]$_ }

if ($scores.Count -eq 0) {
    Write-Output "No scores provided."
    exit 1
}

$stats = $scores | Measure-Object -Average -Minimum -Maximum
$verdict = if ($stats.Average -ge 85) { 'CERTIFIED' } else { 'IN PROGRESS' }

Write-Output "=== StackOverHub Evaluation (PowerShell 7.6) ==="
Write-Output "Candidate : $name"
Write-Output "Scores    : $($scores -join ', ')"
Write-Output "Min / Max : $($stats.Minimum) / $($stats.Maximum)"
Write-Output ("Average   : {0:N2} / 100" -f $stats.Average)
Write-Output "Verdict   : $verdict"
`,
        },
      ],
    },
    {
      id: 'ps-system-info',
      mode: 'POWERSHELL',
      title: '2. Environment & Table Output',
      description: 'Inspects pwsh version and formats structured objects with Format-Table',
      activeFileName: 'script.ps1',
      stdin: '',
      files: [
        {
          name: 'script.ps1',
          language: 'powershell',
          isDefault: true,
          content: `# StackOverHub Studio — PowerShell 7.6 Pipeline Demo
Write-Output "PowerShell Version: $($PSVersionTable.PSVersion)"
Write-Output "OS: $($PSVersionTable.OS)"
Write-Output ""

$modules = @(
    [PSCustomObject]@{ Module = 'Web Dev';    Lessons = 12; Status = 'Active' }
    [PSCustomObject]@{ Module = 'Databases';  Lessons = 8;  Status = 'Active' }
    [PSCustomObject]@{ Module = 'Systems';    Lessons = 10; Status = 'Review' }
)

$modules | Format-Table -AutoSize
`,
        },
      ],
    },
  ],
};
