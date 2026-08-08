/* The Digital Notebook — static, browser-only study workspace */

const $ = (selector) => document.querySelector(selector);
const app = $('#app');
const storagePrefix = 'digital-notebook:';
const databaseConfig = window.DIGITAL_NOTEBOOK_CONFIG || {};
const supabaseClient = databaseConfig.supabaseUrl && databaseConfig.supabasePublishableKey && window.supabase
  ? window.supabase.createClient(databaseConfig.supabaseUrl, databaseConfig.supabasePublishableKey)
  : null;
let currentUser = null;
let authMode = 'signin';

function readStore(key, fallback) {
  try { return JSON.parse(localStorage.getItem(storagePrefix + key)) ?? fallback; }
  catch { return fallback; }
}
function writeStore(key, value) { localStorage.setItem(storagePrefix + key, JSON.stringify(value)); }
function toggleInStore(key, id) {
  const items = readStore(key, []);
  const next = items.includes(id) ? items.filter((item) => item !== id) : [...items, id];
  writeStore(key, next);
  return next;
}
function hasStored(key, id) { return readStore(key, []).includes(id); }

const makeModule = (id, title, summary, data) => ({ id, title, summary, duration: '18 min', ...data });
const quickModule = (id, title, summary, terms, prompt) => makeModule(id, title, summary, {
  overview: `${title} is a high-yield review area. Start by naming the central idea, then explain how the pieces connect. Practice describing it without looking at your notes before moving to an answer-writing question.`,
  ideas: terms.map(([term, text]) => ({ term, text })),
  frame: `For a 10-mark answer, define ${title.toLowerCase()} in one or two lines. Explain the main points in a clear order, include one practical example, and end by stating why it matters.`,
  example: `A quick revision method: cover the notes, write the ${terms.map((term) => term[0]).join(', ')} headings from memory, then fill each heading with one accurate sentence. Gaps tell you exactly what to revisit.`,
  remember: 'Use active recall first; rereading is best used only to repair a gap you have identified.',
  quiz: { question: `Which approach gives the clearest first step when revising ${title.toLowerCase()}?`, options: ['Memorise isolated words', 'Define the idea and connect its parts', 'Skip examples', 'Read once without checking understanding'], answer: 1, feedback: 'A definition plus relationships gives you a structure you can reproduce in an exam.' },
  flashcards: [{ front: title, back: terms[0][1] }, { front: terms[1][0], back: terms[1][1] }, { front: 'Best revision move?', back: 'Recall the structure from memory, then correct the gaps.' }],
  prompt,
});

let subjects = [
  {
    id: 'se', code: '22CSE51', short: 'SE', title: 'Software Engineering & Project Management', color: 'blue',
    description: 'Build reliable software with disciplined processes, clear requirements, and thoughtful project control.',
    modules: [
      makeModule('se-foundations', 'Software engineering foundations', 'Lifecycle activities, quality, and why process matters.', {
        overview: 'Software engineering applies a systematic, measurable approach to building, operating, and maintaining software. It is more than coding: teams must understand the problem, plan the work, build a solution, verify it, and improve it over time.',
        ideas: [{ term: 'Product', text: 'The software and supporting artefacts delivered to a user.' }, { term: 'Process', text: 'The organised set of activities used to create and evolve the product.' }, { term: 'Quality', text: 'Fitness for stated and implied needs: correct, dependable, usable, and maintainable.' }, { term: 'Maintenance', text: 'Changing software after delivery to fix, adapt, or improve it.' }],
        frame: 'Begin with a definition. List the core life-cycle activities—specification, design/implementation, validation, and evolution—and explain why a repeatable process helps teams manage complexity and quality.',
        example: 'A college portal may begin as a login screen, but a sound process also asks: Who can reset passwords? What happens when marks are corrected? How is student data protected? Those questions turn “code” into an engineered system.',
        remember: 'A process is not bureaucracy for its own sake; it makes quality, cost, and delivery risks visible early.',
        quiz: { question: 'Which activity makes sure software continues to meet needs after it is delivered?', options: ['Specification', 'Evolution and maintenance', 'Coding only', 'Feasibility study only'], answer: 1, feedback: 'Evolution/maintenance adapts and improves software after release.' },
        flashcards: [{ front: 'Four broad life-cycle activities', back: 'Specification → development → validation → evolution.' }, { front: 'Why use a process?', back: 'To coordinate work and make quality, cost, and risk manageable.' }, { front: 'Software engineering', back: 'A systematic and disciplined approach to software development and maintenance.' }],
        prompt: 'Define software engineering. Explain the major software process activities and show how they help deliver quality software.'
      }),
      makeModule('se-process', 'Process models & agile delivery', 'Waterfall, incremental delivery, and when agile fits.', {
        overview: 'A process model is a simplified representation of how work flows through a project. No single model is universally best: choose based on requirement stability, risk, team capability, regulation, and the value of early feedback.',
        ideas: [{ term: 'Waterfall', text: 'A plan-driven sequence with distinct phases; useful when requirements are stable and evidence is required.' }, { term: 'Incremental', text: 'Delivers useful slices of the product in stages so users can gain value earlier.' }, { term: 'Agile', text: 'Uses short feedback cycles, frequent collaboration, and adaptable plans.' }, { term: 'Iteration', text: 'A repeated cycle of planning, building, checking, and learning.' }],
        frame: 'Define process model, then compare models against requirement change, feedback speed, documentation needs, and delivery risk. Finish with a context-based recommendation rather than claiming one model is always superior.',
        example: 'A payroll system with legal rules may benefit from planned documentation and formal checks. A new student community app benefits from short increments because real users quickly reveal what they actually need.',
        remember: 'Agile does not mean “no plan.” It means plans are updated using frequent evidence.',
        quiz: { question: 'Which situation most strongly favours incremental development?', options: ['No user feedback is possible', 'Useful features can be delivered in small independent slices', 'All requirements are fixed by law', 'The product must be built once and never changed'], answer: 1, feedback: 'Incremental delivery is valuable when working slices can reach users early.' },
        flashcards: [{ front: 'Waterfall strength', back: 'Clear milestones and documentation for stable, well-understood work.' }, { front: 'Incremental delivery', back: 'Release usable functionality in stages, learning between stages.' }, { front: 'Agile principle', back: 'Use short feedback loops to adapt the plan and product.' }],
        prompt: 'Compare the waterfall and incremental process models. Recommend a model for a new campus-event application and justify your choice.'
      }),
      makeModule('se-requirements', 'Requirements engineering', 'Elicitation, specification, validation, and change control.', {
        overview: 'Requirements engineering discovers, documents, checks, and manages what a system must do and the constraints under which it must operate. High-quality requirements are clear, testable, feasible, and traceable to a stakeholder need.',
        ideas: [{ term: 'Functional requirement', text: 'A service or behaviour the system must provide.' }, { term: 'Non-functional requirement', text: 'A quality or constraint such as performance, security, usability, or legal compliance.' }, { term: 'Elicitation', text: 'Finding requirements through interviews, observation, workshops, prototypes, and documents.' }, { term: 'Validation', text: 'Checking requirements for correctness, consistency, completeness, realism, and testability.' }],
        frame: 'State the purpose of requirements engineering. Present elicitation, analysis/negotiation, specification, validation, and management in sequence. Use a functional and non-functional example to make the distinction precise.',
        example: '“The system shall let students download a marks card” is functional. “The marks card shall download within 3 seconds for 95% of requests” is a measurable non-functional performance requirement.',
        remember: 'If a requirement cannot be tested, it is usually too vague. Replace “fast” with a measurable target.',
        quiz: { question: '“The portal shall be available 99.5% of the time during registration week” is a:', options: ['Functional requirement', 'Non-functional requirement', 'Use case actor', 'Design pattern'], answer: 1, feedback: 'Availability is a quality attribute, so it is non-functional.' },
        flashcards: [{ front: 'Functional vs non-functional', back: 'Functional = what the system does; non-functional = quality/constraint on how it operates.' }, { front: 'Requirement validation checks', back: 'Validity, consistency, completeness, realism, and verifiability.' }, { front: 'Good requirement', back: 'Clear, feasible, testable, unambiguous, and traceable.' }],
        prompt: 'Explain the requirements engineering process. Differentiate functional and non-functional requirements with suitable examples.'
      }),
      makeModule('se-modeling', 'UML & visual modelling', 'Turn requirements into understandable system models.', {
        overview: 'Visual models help stakeholders agree on a system before it is expensive to build. UML supplies standard notations for different viewpoints: what users do, how objects are structured, and how interactions unfold.',
        ideas: [{ term: 'Use-case diagram', text: 'Shows actors and the services they expect from the system.' }, { term: 'Class diagram', text: 'Shows classes, attributes, operations, and relationships.' }, { term: 'Association', text: 'A structural relationship between classes.' }, { term: 'Sequence diagram', text: 'Shows time-ordered messages among objects for one scenario.' }],
        frame: 'Introduce UML as a communication language. Name the diagram, identify its main elements, explain what question it answers, then add a small domain example. Do not treat a diagram as decoration—interpret it.',
        example: 'In a library system, Member borrows Loan, and Loan refers to Book. A multiplicity of 1..* from Member to Loan means a member can have one or more loans; the wording must match the chosen business rule.',
        remember: 'Use cases describe user goals; class diagrams describe static structure; sequence diagrams describe behaviour over time.',
        quiz: { question: 'Which UML diagram is most useful for showing messages exchanged when a student submits an assignment?', options: ['Class diagram', 'Use-case diagram', 'Sequence diagram', 'Deployment diagram'], answer: 2, feedback: 'A sequence diagram captures time-ordered messages among participants.' },
        flashcards: [{ front: 'Use-case diagram answers', back: 'Who uses the system and what goals/services they need.' }, { front: 'Class diagram answers', back: 'What objects/classes exist and how they are related.' }, { front: 'Sequence diagram answers', back: 'What messages are exchanged, in what order, for a scenario.' }],
        prompt: 'Explain the role of UML in software engineering. Compare use-case, class, and sequence diagrams using a library-management example.'
      }),
      makeModule('se-management', 'Estimation, risk & project control', 'Plan work realistically and act before risks become issues.', {
        overview: 'Project management balances scope, time, cost, quality, people, and risk. Estimates are predictions, not promises; they should be based on evidence, recorded assumptions, and revised as the project learns more.',
        ideas: [{ term: 'Effort', text: 'Work required, often measured in person-hours or person-months.' }, { term: 'Schedule', text: 'Calendar time and dependencies needed to complete the work.' }, { term: 'Risk exposure', text: 'A way to prioritise risk using probability and impact.' }, { term: 'Mitigation', text: 'Action that lowers a risk’s probability or impact before it occurs.' }],
        frame: 'Define project planning and distinguish effort from duration. Explain identify → analyse → plan response → monitor for risks. A concise risk register example makes the answer stronger.',
        example: 'Risk: payment gateway approval is delayed. Probability: medium; impact: high. Mitigation: integrate a sandbox early and prepare an alternate gateway. Contingency: release without card payments temporarily.',
        remember: 'A risk is a possible future event; an issue is a problem already happening. Manage risks early.',
        quiz: { question: 'A risk with low probability but very high impact should usually be:', options: ['Ignored', 'Documented and given a response plan', 'Treated as complete', 'Removed from the schedule'], answer: 1, feedback: 'High impact can justify planned mitigation even when probability is low.' },
        flashcards: [{ front: 'Effort vs duration', back: 'Effort is work; duration is calendar time. Adding people does not always reduce duration.' }, { front: 'Risk exposure', back: 'Use probability and impact to decide attention and response.' }, { front: 'Risk register', back: 'Records risk, cause, probability, impact, owner, mitigation, and contingency.' }],
        prompt: 'Explain software project risk management. Prepare a small risk register for an online examination system.'
      })
    ]
  },
  {
    id: 'daa', code: '22CSE52', short: 'DAA', title: 'Design & Analysis of Algorithms', color: 'mint',
    description: 'Learn to reason about efficiency and choose the right design technique for a problem.',
    modules: [
      makeModule('daa-analysis', 'Asymptotic analysis', 'Growth rates, time complexity, and meaningful comparisons.', {
        overview: 'Algorithm analysis estimates how resource use grows as input size n grows. Asymptotic notation deliberately ignores machine-specific constants so we can compare scalable behaviour.',
        ideas: [{ term: 'Big-O', text: 'An upper bound: the algorithm grows no faster than a stated order for large n.' }, { term: 'Big-Ω', text: 'A lower bound on growth.' }, { term: 'Big-Θ', text: 'A tight bound: upper and lower orders match.' }, { term: 'Dominant term', text: 'The fastest-growing term that controls large-n behaviour.' }],
        frame: 'Define asymptotic notation, state why constants/lower-order terms are ignored, then show how nested loops or recurrences produce a complexity. Mention best, average, and worst case where relevant.',
        example: 'For a loop running n times with a constant-time statement, T(n) = an + b, so the dominant term is n and the time complexity is Θ(n). Two independent nested n-loops give Θ(n²).',
        remember: 'Big-O describes growth, not a stopwatch reading. O(n) can still be slower than O(n²) for tiny inputs because constants matter in practice.',
        quiz: { question: 'What is the dominant complexity of 4n² + 12n + 9?', options: ['Θ(n)', 'Θ(n²)', 'Θ(4n²)', 'Θ(1)'], answer: 1, feedback: 'n² dominates for large n; constants are omitted.' },
        flashcards: [{ front: 'Big-O', back: 'Asymptotic upper bound on growth.' }, { front: 'Big-Θ', back: 'Tight asymptotic bound.' }, { front: 'Nested loops n × n', back: 'Usually Θ(n²), if the inner loop runs n times for every outer iteration.' }],
        prompt: 'Explain asymptotic notations O, Ω, and Θ. Analyse the running time of a nested-loop algorithm with n iterations in each loop.'
      }),
      makeModule('daa-divide', 'Divide and conquer', 'Split, solve subproblems, combine, and analyse recurrences.', {
        overview: 'Divide and conquer solves a problem by dividing it into smaller similar problems, recursively solving them, then combining their results. It works especially well when subproblems are independent and the combination step is efficient.',
        ideas: [{ term: 'Divide', text: 'Break the problem into smaller instances.' }, { term: 'Conquer', text: 'Solve each instance recursively, stopping at a base case.' }, { term: 'Combine', text: 'Build the full answer from subanswers.' }, { term: 'Recurrence', text: 'An equation such as T(n)=2T(n/2)+n that models recursive work.' }],
        frame: 'Write the three steps. Use merge sort or binary search as an example. State the recurrence and explain the resulting order rather than memorising an answer with no reasoning.',
        example: 'Merge sort divides an array into halves, recursively sorts both halves, then merges in linear time. T(n)=2T(n/2)+n, producing Θ(n log n).',
        remember: 'Binary search is divide and conquer, but its combine cost is constant: T(n)=T(n/2)+O(1)=Θ(log n).',
        quiz: { question: 'Which recurrence models merge sort?', options: ['T(n)=T(n−1)+1', 'T(n)=2T(n/2)+n', 'T(n)=nT(n−1)', 'T(n)=n²+n'], answer: 1, feedback: 'Merge sort solves two half-sized problems and merges in linear time.' },
        flashcards: [{ front: 'Merge sort complexity', back: 'Θ(n log n).' }, { front: 'Binary search precondition', back: 'The input must be sorted (or ordered by a monotonic predicate).' }, { front: 'D&C pattern', back: 'Divide → conquer recursively → combine.' }],
        prompt: 'Explain divide-and-conquer strategy with merge sort. Derive its time complexity using a recurrence.'
      }),
      makeModule('daa-greedy-dp', 'Greedy & dynamic programming', 'Recognise local choices, overlapping subproblems, and optimal substructure.', {
        overview: 'Greedy algorithms commit to a locally best choice and never revisit it. Dynamic programming stores results of repeated subproblems. The two techniques suit different structure; recognising that structure matters more than memorising labels.',
        ideas: [{ term: 'Greedy-choice property', text: 'A locally optimal choice can be part of a global optimum.' }, { term: 'Optimal substructure', text: 'An optimal solution contains optimal solutions to subproblems.' }, { term: 'Overlapping subproblems', text: 'The same subproblems recur many times.' }, { term: 'Memoisation', text: 'Top-down dynamic programming that caches solved subproblems.' }],
        frame: 'Compare the two techniques by decision rule, revisiting choices, and use of stored subresults. For greedy, include a proof idea or counterexample warning. For DP, give a state, recurrence, base case, and fill order.',
        example: 'For 0/1 knapsack, taking the best value/weight ratio greedily can fail. DP uses a state such as dp[i][w] = best value using first i items within capacity w, ensuring all meaningful choices are considered once.',
        remember: 'Greedy needs a correctness argument. “It feels best now” is not a proof.',
        quiz: { question: 'Which feature most directly indicates dynamic programming?', options: ['Only one pass through the data', 'Repeated subproblems whose answers can be stored', 'Always choose the smallest input', 'No base cases'], answer: 1, feedback: 'DP avoids recomputing overlapping subproblems by storing answers.' },
        flashcards: [{ front: 'Memoisation', back: 'Top-down recursion plus a cache.' }, { front: 'Tabulation', back: 'Bottom-up dynamic programming table.' }, { front: 'Greedy correctness', back: 'Requires proof that a safe local choice leads to a global optimum.' }],
        prompt: 'Differentiate greedy algorithms and dynamic programming. Explain why the 0/1 knapsack problem is normally solved using dynamic programming.'
      }),
      makeModule('daa-graphs', 'Graph algorithms', 'Model networks and choose traversal or shortest-path methods.', {
        overview: 'Graphs represent entities and relationships: vertices are entities, edges are connections. Once a problem is modelled as a graph, a standard traversal or optimisation algorithm often becomes available.',
        ideas: [{ term: 'BFS', text: 'Explores level by level using a queue; gives shortest paths by edge count in unweighted graphs.' }, { term: 'DFS', text: 'Explores deeply using recursion or a stack; useful for reachability, cycles, and ordering.' }, { term: 'Dijkstra', text: 'Finds shortest paths from one source when edge weights are non-negative.' }, { term: 'MST', text: 'A minimum spanning tree connects all vertices with minimum total edge weight.' }],
        frame: 'State the graph type and the goal first. Explain the data structure, the main loop, correctness condition, and complexity. Always mention preconditions such as non-negative weights for Dijkstra.',
        example: 'To find the minimum number of friend links from A to B in an unweighted social graph, use BFS. The first time B is visited, its distance is minimum because BFS visits levels in increasing edge count.',
        remember: 'Dijkstra is not valid with negative edge weights; use Bellman–Ford when negatives may exist.',
        quiz: { question: 'Which algorithm finds shortest paths by number of edges in an unweighted graph?', options: ['DFS', 'BFS', 'Kruskal', 'Merge sort'], answer: 1, feedback: 'BFS explores vertices in increasing distance (number of edges) from the source.' },
        flashcards: [{ front: 'BFS data structure', back: 'Queue.' }, { front: 'DFS data structure', back: 'Stack or recursion.' }, { front: 'Dijkstra condition', back: 'All edge weights must be non-negative.' }],
        prompt: 'Explain BFS and DFS. Compare their traversal strategy, data structures, applications, and time complexity.'
      })
    ]
  },
  {
    id: 'dbms', code: '22CSE53', short: 'DB', title: 'Database Management Systems', color: 'lilac',
    description: 'Design trustworthy data systems, write meaningful queries, and preserve consistency under change.',
    modules: [
      makeModule('dbms-model', 'Data modelling & ER design', 'Represent real-world data before creating tables.', {
        overview: 'A data model describes the information an organisation needs and the relationships among that information. Entity–relationship modelling is a conceptual step: it clarifies the domain before implementation details such as SQL types appear.',
        ideas: [{ term: 'Entity', text: 'A distinct real-world object or concept, such as Student or Course.' }, { term: 'Attribute', text: 'A property of an entity, such as studentId or email.' }, { term: 'Relationship', text: 'A meaningful connection between entities, such as enrols in.' }, { term: 'Cardinality', text: 'How many instances can participate: 1:1, 1:N, or M:N.' }],
        frame: 'Define ER modelling. Identify entities, keys, attributes, relationships, and cardinality. Then explain how a many-to-many relationship becomes a separate relation/table when mapped to the relational model.',
        example: 'Student and Course are many-to-many: each student may enrol in many courses, and each course has many students. Enrolment is an associative entity with attributes such as enrolDate and grade.',
        remember: 'Do not make every noun an entity. An entity needs independent identity and meaningful attributes or relationships.',
        quiz: { question: 'How should a many-to-many Student–Course relationship normally be represented in relational tables?', options: ['A column with all course names', 'An associative Enrolment table', 'Duplicate Student rows', 'A single shared primary key'], answer: 1, feedback: 'An associative table stores one row per relationship instance and its attributes.' },
        flashcards: [{ front: 'Entity', back: 'An independently identifiable real-world object or concept.' }, { front: 'Primary key', back: 'Attribute(s) that uniquely identify a row.' }, { front: 'M:N mapping', back: 'Create an associative relation with foreign keys to both entities.' }],
        prompt: 'Draw and explain an ER model for a course-registration system. Show entities, cardinalities, keys, and the handling of enrolment.'
      }),
      makeModule('dbms-normalization', 'Functional dependencies & normalisation', 'Reduce redundancy and prevent update anomalies.', {
        overview: 'Normalisation organises relations using functional dependencies so that facts are stored once in the appropriate place. Its goal is not to create as many tables as possible; it is to reduce harmful redundancy while retaining useful dependencies.',
        ideas: [{ term: 'Functional dependency', text: 'X → Y means each X value determines exactly one Y value.' }, { term: '1NF', text: 'Values are atomic and there are no repeating groups.' }, { term: '2NF', text: 'In 1NF, with no partial dependency on part of a composite key.' }, { term: '3NF', text: 'In 2NF, with no transitive dependency of non-key attributes on a key.' }],
        frame: 'State the relation and candidate key first. List functional dependencies. Identify partial or transitive dependency, decompose into relations, and say which anomaly the decomposition prevents. Include the lossless-join concern.',
        example: 'In Enrolment(studentId, courseId, studentName, courseTitle), studentId → studentName and courseId → courseTitle. StudentName and courseTitle depend on only part of the composite key, so split Student, Course, and Enrolment.',
        remember: 'A partial dependency needs a composite key. A transitive dependency passes through a non-key attribute.',
        quiz: { question: 'Which anomaly occurs when changing one fact requires edits in several rows?', options: ['Insertion anomaly', 'Update anomaly', 'Deletion anomaly', 'Index anomaly'], answer: 1, feedback: 'Repeated facts make updates inconsistent unless every copy is changed.' },
        flashcards: [{ front: 'FD X → Y', back: 'Knowing X determines one value of Y.' }, { front: 'Partial dependency', back: 'A non-key attribute depends on only part of a composite key.' }, { front: '3NF goal', back: 'Remove transitive dependency of non-key attributes on a key.' }],
        prompt: 'Explain normalisation up to 3NF. Normalise a relation that stores student, course, and instructor details together.'
      }),
      makeModule('dbms-sql', 'SQL & relational operations', 'Ask precise questions of relational data.', {
        overview: 'SQL expresses what result is needed; the DBMS chooses an efficient execution strategy. Strong SQL starts with the data grain—what one output row represents—then combines filtering, joins, grouping, and ordering deliberately.',
        ideas: [{ term: 'SELECT', text: 'Chooses result columns or expressions.' }, { term: 'JOIN', text: 'Combines rows through a relationship condition.' }, { term: 'WHERE', text: 'Filters rows before grouping.' }, { term: 'HAVING', text: 'Filters groups after aggregation.' }],
        frame: 'Describe the required output row. Identify source tables and join keys. Apply WHERE for row conditions, GROUP BY for aggregation level, and HAVING for aggregate conditions. Explain NULL and duplicate behaviour when relevant.',
        example: 'To list courses with more than 30 enrolments: join Course to Enrolment, group by course identity, count enrolments, then use HAVING COUNT(*) > 30. Putting COUNT(*) in WHERE is invalid because grouping has not happened yet.',
        remember: 'WHERE filters individual rows; HAVING filters aggregated groups.',
        quiz: { question: 'Which clause filters groups after COUNT or SUM is calculated?', options: ['WHERE', 'ORDER BY', 'HAVING', 'FROM'], answer: 2, feedback: 'HAVING applies after grouping and aggregation.' },
        flashcards: [{ front: 'INNER JOIN', back: 'Returns rows with matching join values in both tables.' }, { front: 'LEFT JOIN', back: 'Keeps all left-table rows even when no right-table match exists.' }, { front: 'WHERE vs HAVING', back: 'WHERE filters rows before grouping; HAVING filters groups after aggregation.' }],
        prompt: 'Explain the use of SELECT, WHERE, GROUP BY, HAVING, and JOIN. Write a query outline to find courses with more than 30 enrolled students.'
      }),
      makeModule('dbms-transactions', 'Transactions, concurrency & recovery', 'Keep data correct when many operations happen together.', {
        overview: 'A transaction groups related reads and writes into one logical unit of work. The DBMS must protect correctness even if several users act concurrently or a failure interrupts an operation.',
        ideas: [{ term: 'Atomicity', text: 'All transaction actions occur, or none do.' }, { term: 'Consistency', text: 'A valid transaction preserves declared rules and constraints.' }, { term: 'Isolation', text: 'Concurrent transactions should not interfere in unacceptable ways.' }, { term: 'Durability', text: 'A committed result survives subsequent failures.' }],
        frame: 'Introduce a transaction and ACID. Give a transfer example, then describe a concurrency problem such as lost update or dirty read. Explain how locking, timestamps, or recovery logs address the risk.',
        example: 'A bank transfer deducts ₹500 from A and adds ₹500 to B. If a crash occurs after the deduction but before the addition, atomicity and recovery ensure the system rolls back or completes both changes—not one.',
        remember: 'COMMIT makes a successful transaction durable; ROLLBACK cancels its uncommitted effects.',
        quiz: { question: 'Which ACID property prevents half of a money transfer from remaining after a failure?', options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], answer: 0, feedback: 'Atomicity ensures all-or-nothing execution.' },
        flashcards: [{ front: 'ACID', back: 'Atomicity, Consistency, Isolation, Durability.' }, { front: 'Dirty read', back: 'Reading another transaction’s uncommitted change.' }, { front: 'Lost update', back: 'One concurrent write overwrites another without proper coordination.' }],
        prompt: 'Explain ACID properties with a banking transaction. Discuss any two concurrency problems and their control mechanisms.'
      })
    ]
  },
  {
    id: 'ai', code: '22CSE544', short: 'AI', title: 'Artificial Intelligence', color: 'peach',
    description: 'Represent problems, search intelligently, reason under uncertainty, and learn from data.',
    modules: [
      makeModule('ai-search', 'Intelligent agents & search', 'Represent states, actions, goals, and paths.', {
        overview: 'An intelligent agent perceives an environment and chooses actions to achieve goals. Search converts a problem into states and legal transitions, then explores that space for a path to a goal.',
        ideas: [{ term: 'State space', text: 'All configurations reachable from the starting situation.' }, { term: 'Initial state', text: 'The configuration where problem solving begins.' }, { term: 'Goal test', text: 'A condition that recognises a desired state.' }, { term: 'Path cost', text: 'The cost accumulated along a sequence of actions.' }],
        frame: 'Define agent or search problem, then specify initial state, actions/successor function, goal test, and path cost. Compare uninformed methods using completeness, optimality, time, and space.',
        example: 'In route finding, cities are states, roads are actions, the destination is the goal test, and kilometres or travel time are path costs. This model lets the same search framework solve many domains.',
        remember: 'A correct problem representation often matters more than a clever search technique applied to the wrong states.',
        quiz: { question: 'What tells a search algorithm it has reached an acceptable solution?', options: ['Heuristic', 'Goal test', 'Queue only', 'Path cost only'], answer: 1, feedback: 'The goal test recognises a desired state.' },
        flashcards: [{ front: 'State space', back: 'All possible problem configurations reachable through actions.' }, { front: 'Goal test', back: 'Checks whether a state satisfies the objective.' }, { front: 'Path cost', back: 'The total cost of actions in a path.' }],
        prompt: 'Formulate the route-finding problem as a state-space search problem. Explain the role of each problem formulation component.'
      }),
      makeModule('ai-informed', 'Heuristic & informed search', 'Use estimates to focus exploration without losing guarantees.', {
        overview: 'Informed search uses a heuristic h(n), an estimate of remaining cost, to decide what to explore next. Good heuristics reduce unnecessary search; admissible and consistent heuristics are especially important for A* guarantees.',
        ideas: [{ term: 'Heuristic h(n)', text: 'Estimated cost from state n to a goal.' }, { term: 'Greedy best-first', text: 'Expands the state with smallest h(n); often fast but not guaranteed optimal.' }, { term: 'A*', text: 'Uses f(n)=g(n)+h(n), balancing cost so far and estimated remainder.' }, { term: 'Admissible', text: 'A heuristic that never overestimates the true remaining cost.' }],
        frame: 'Define informed search and h(n). Contrast greedy best-first with A* by their evaluation functions. State the admissibility condition and connect it to A* optimality for an appropriate graph-search implementation.',
        example: 'On a map, straight-line distance to the destination is usually an admissible heuristic for road distance: it cannot exceed the length of the actual road path. A* adds this estimate to distance already travelled.',
        remember: 'A* is not “just heuristic search”: g(n) protects it from ignoring a very expensive path already taken.',
        quiz: { question: 'Which evaluation function is used by A* search?', options: ['f(n)=h(n)', 'f(n)=g(n)+h(n)', 'f(n)=g(n)−h(n)', 'f(n)=n²'], answer: 1, feedback: 'A* balances actual path cost g with heuristic estimate h.' },
        flashcards: [{ front: 'A* function', back: 'f(n)=g(n)+h(n).' }, { front: 'Admissible heuristic', back: 'Never overestimates the true cost to a goal.' }, { front: 'Greedy best-first', back: 'Chooses the smallest h(n), ignoring g(n).' }],
        prompt: 'Explain heuristic search. Compare greedy best-first search and A* search, including their evaluation functions and optimality.'
      }),
      makeModule('ai-logic', 'Knowledge representation & logic', 'Store facts and derive conclusions transparently.', {
        overview: 'Knowledge representation gives an AI system a language for facts, relationships, rules, and uncertainty. Logic is valuable because its inferences can be inspected: conclusions follow from explicit statements and rules.',
        ideas: [{ term: 'Proposition', text: 'A statement that is true or false.' }, { term: 'Predicate', text: 'Represents properties/relations involving objects, e.g. Enrolled(Asha, AI).' }, { term: 'Inference', text: 'Deriving new statements from known facts and rules.' }, { term: 'Resolution', text: 'A rule of inference often used to prove statements by contradiction.' }],
        frame: 'Introduce the representation language, write a few facts and a rule, then show one inference step. Explain why representation affects what questions can be answered efficiently.',
        example: 'Facts: Student(Asha), Studies(Asha, AI). Rule: Student(x) ∧ Studies(x, AI) → NeedsLabAccess(x). Inference derives NeedsLabAccess(Asha) in an explainable way.',
        remember: 'A rule is not a fact. Rules express general relationships; facts state information about particular objects.',
        quiz: { question: 'What does an inference mechanism do?', options: ['Draws an interface', 'Derives conclusions from represented knowledge', 'Deletes all facts', 'Measures processor speed'], answer: 1, feedback: 'Inference applies rules to known facts to derive new conclusions.' },
        flashcards: [{ front: 'Predicate logic', back: 'Represents objects, properties, and relationships with variables and predicates.' }, { front: 'Inference', back: 'Deriving a conclusion from facts and rules.' }, { front: 'Knowledge base', back: 'Stored facts and rules used for reasoning.' }],
        prompt: 'Explain knowledge representation using propositional and predicate logic. Illustrate inference using a small set of facts and rules.'
      }),
      makeModule('ai-uncertainty', 'Uncertainty & machine learning', 'Make and evaluate predictions when information is incomplete.', {
        overview: 'Real-world data is incomplete, noisy, and variable. Probability represents uncertainty; machine learning uses examples to discover patterns that generalise to new cases. Both demand careful evaluation rather than trusting a single impressive result.',
        ideas: [{ term: 'Prior', text: 'Belief about an event before seeing new evidence.' }, { term: 'Posterior', text: 'Updated belief after considering evidence.' }, { term: 'Training set', text: 'Examples used to fit a model.' }, { term: 'Overfitting', text: 'Learning training noise so well that new-data performance suffers.' }],
        frame: 'Define the task and data. Explain training/validation/test separation, a suitable metric, and overfitting control. For Bayes, distinguish prior, likelihood, and posterior in words before writing the formula.',
        example: 'A spam filter trained only on old emails may score perfectly on training data but fail on new wording. A held-out test set checks whether the model has learned general patterns rather than memorised examples.',
        remember: 'High accuracy can hide problems in imbalanced data. Choose metrics that match the cost of false positives and false negatives.',
        quiz: { question: 'What is overfitting?', options: ['A model generalises well to new data', 'A model learns noise in training data and performs poorly on new data', 'A database is normalised', 'A search tree has no nodes'], answer: 1, feedback: 'Overfitting is poor generalisation caused by fitting training details too closely.' },
        flashcards: [{ front: 'Prior probability', back: 'Belief before new evidence.' }, { front: 'Posterior probability', back: 'Belief after incorporating evidence.' }, { front: 'Overfitting control', back: 'Use validation, simpler models/regularisation, and representative data.' }],
        prompt: 'Explain the machine-learning workflow from data splitting to evaluation. What is overfitting and how can it be reduced?'
      })
    ]
  },
  {
    id: 'daalab', code: '22CSL52', short: 'AL', title: 'Algorithms Lab', color: 'yellow', description: 'Translate algorithmic ideas into correct, testable programs.',
    modules: [
      quickModule('al-complexity', 'Experimental analysis', 'Measure behaviour and compare it with theoretical complexity.', [['Test case', 'A chosen input used to expose a property or fault.'], ['Benchmark', 'A controlled measurement used to compare implementations.'], ['Edge case', 'A boundary or unusual input that commonly exposes errors.'], ['Invariant', 'A condition that remains true throughout a loop or algorithm.']], 'Design an experiment to compare insertion sort and merge sort. Specify data sizes, input patterns, measured metric, and expected result.'),
      quickModule('al-recursion', 'Recursive algorithms', 'Implement base cases, smaller calls, and correct combination.', [['Base case', 'A smallest input solved directly.'], ['Recursive case', 'A case reduced to a smaller instance.'], ['Stack frame', 'Stored context for a single function call.'], ['Termination', 'Every recursive path must reach a base case.']], 'Write and trace a recursive binary search. Explain the base case, recursive calls, and why the array must be sorted.'),
      quickModule('al-graphs', 'Graph implementation', 'Build adjacency structures and verify traversal output.', [['Adjacency list', 'Stores each vertex with its outgoing neighbours.'], ['Visited set', 'Prevents repeated processing in a traversal.'], ['Queue', 'Supports BFS level-order exploration.'], ['Stack', 'Supports DFS or an iterative depth-first traversal.']], 'Implement BFS using an adjacency list. Show the traversal order for a small graph and state its time complexity.')]
  },
  {
    id: 'dbmslab', code: '22CSL53', short: 'DL', title: 'DBMS Lab', color: 'blue', description: 'Design schemas, write SQL, and inspect real database behaviour.',
    modules: [
      quickModule('dl-schema', 'Schema design & constraints', 'Create tables that protect data integrity from the start.', [['Primary key', 'Uniquely identifies each row.'], ['Foreign key', 'References a key in another relation.'], ['NOT NULL', 'Prevents a required value from being absent.'], ['CHECK', 'Enforces a rule on permitted values.']], 'Design Student, Course, and Enrolment tables. Identify primary keys, foreign keys, and at least two integrity constraints.'),
      quickModule('dl-queries', 'SQL query practice', 'Write joins, aggregates, and nested queries with a clear row grain.', [['Join key', 'Column(s) that link related rows.'], ['Aggregate', 'A function such as COUNT, SUM, AVG, MIN, or MAX.'], ['Subquery', 'A query nested inside another query.'], ['Alias', 'A temporary readable name for a table or result column.']], 'Write a query to find students who are enrolled in more courses than the average student. Explain the aggregate levels involved.'),
      quickModule('dl-transactions', 'Transactions & recovery lab', 'Observe commit, rollback, and concurrent update effects.', [['COMMIT', 'Makes a transaction’s changes permanent.'], ['ROLLBACK', 'Cancels uncommitted changes.'], ['Lock', 'Coordinates conflicting access to data.'], ['Log', 'Records changes so recovery can redo or undo work.']], 'Create a two-step funds transfer and test what happens before COMMIT, after ROLLBACK, and after COMMIT.')]
  },
  {
    id: 'research', code: '22RMK55', short: 'RM', title: 'Research Methodology & IPR', color: 'lilac', description: 'Frame worthwhile questions, use evidence responsibly, and protect innovation.',
    modules: [
      quickModule('rm-problem', 'Research problem & design', 'Turn an area of interest into a focused, researchable question.', [['Research gap', 'What is not yet adequately known or solved.'], ['Objective', 'A concrete outcome the study aims to achieve.'], ['Hypothesis', 'A testable tentative claim about variables.'], ['Methodology', 'The planned approach for collecting and analysing evidence.']], 'Formulate a research problem on student use of learning apps. State the gap, objectives, research question, and a suitable method.'),
      quickModule('rm-evidence', 'Literature review & ethics', 'Evaluate sources, cite clearly, and respect participants.', [['Primary source', 'Original research or first-hand evidence.'], ['Citation', 'A reference that lets readers locate a source.'], ['Plagiarism', 'Presenting another’s work or ideas as one’s own.'], ['Informed consent', 'Voluntary agreement based on understandable information.']], 'Explain how you would conduct a focused literature review and protect ethics when surveying students.'),
      quickModule('rm-ipr', 'Intellectual property rights', 'Match a creative or technical asset to appropriate protection.', [['Patent', 'Protects a new, useful, non-obvious invention for a limited term.'], ['Copyright', 'Protects original expression such as code, writing, and art.'], ['Trademark', 'Protects a distinctive brand identifier.'], ['Trade secret', 'Protects valuable confidential know-how kept secret.']], 'Compare patents, copyright, trademarks, and trade secrets using examples from a student software startup.')]
  },
  {
    id: 'thinking', code: '22SDK56', short: 'CT', title: 'Critical & Creative Thinking', color: 'peach', description: 'Question assumptions, build sound arguments, and generate better options.',
    modules: [
      quickModule('ct-arguments', 'Arguments & evidence', 'Separate claims, reasons, evidence, and assumptions.', [['Claim', 'A statement that can be supported or challenged.'], ['Evidence', 'Information used to support a claim.'], ['Assumption', 'An unstated belief required for an argument to hold.'], ['Counterargument', 'A reasoned challenge that tests an argument’s strength.']], 'Analyse the claim “online learning always improves results.” Identify assumptions, needed evidence, and a balanced conclusion.'),
      quickModule('ct-bias', 'Bias & decision making', 'Recognise shortcuts that distort judgement.', [['Confirmation bias', 'Seeking or overweighting evidence that agrees with an existing belief.'], ['Anchoring', 'Relying too strongly on the first number or idea encountered.'], ['Opportunity cost', 'The value of the best alternative given up.'], ['Criteria', 'Standards used to compare options consistently.']], 'Create a decision matrix for selecting a project topic. Explain how it reduces bias and forces trade-offs into the open.'),
      quickModule('ct-creative', 'Creative problem solving', 'Explore options before converging on a well-justified solution.', [['Divergent thinking', 'Generating many varied possibilities.'], ['Convergent thinking', 'Selecting and refining the most promising option.'], ['Constraint', 'A limit that focuses the solution space.'], ['Prototype', 'A quick representation used to test an idea.']], 'Apply divergent and convergent thinking to reduce queue time at a college canteen. Give ideas, evaluation criteria, and a prototype.' )]
  },
  {
    id: 'evs', code: '22ESK57', short: 'EV', title: 'Environmental Studies', color: 'mint', description: 'Connect environmental systems, human impact, and practical sustainability.',
    modules: [
      quickModule('evs-ecosystems', 'Ecosystems & biodiversity', 'Understand energy flow, interdependence, and conservation.', [['Ecosystem', 'Organisms interacting with each other and their physical environment.'], ['Food web', 'Interconnected food chains showing energy transfer.'], ['Biodiversity', 'Variety of life at genetic, species, and ecosystem levels.'], ['Conservation', 'Protection and sustainable management of natural resources.']], 'Explain energy flow in an ecosystem and discuss why biodiversity conservation is important for ecological resilience.'),
      quickModule('evs-pollution', 'Pollution & waste', 'Identify sources, pathways, effects, and prevention at the source.', [['Pollutant', 'A substance or energy input that harms environmental quality.'], ['Eutrophication', 'Excess nutrients causing algal growth and oxygen depletion in water.'], ['Segregation', 'Separating waste streams so they can be treated appropriately.'], ['Circular economy', 'Keeping materials in use through reuse, repair, and recycling.']], 'Analyse a campus waste problem. Trace its causes and propose prevention, segregation, treatment, and monitoring steps.'),
      quickModule('evs-climate', 'Climate action & sustainability', 'Relate emissions, adaptation, equity, and everyday action.', [['Mitigation', 'Reducing greenhouse-gas emissions or increasing carbon sinks.'], ['Adaptation', 'Adjusting to actual or expected climate impacts.'], ['Carbon footprint', 'Total greenhouse-gas emissions associated with an activity.'], ['Sustainable development', 'Meeting present needs without compromising future generations.']], 'Differentiate climate-change mitigation and adaptation. Propose an actionable sustainability plan for a college campus.')]
  }
];

const state = { view: 'dashboard', subjectId: null, moduleId: null, tab: 'overview', flashIndex: 0 };
let timerSeconds = 25 * 60;
let timerRunning = false;
let timerHandle = null;
const starterPlannerTasks = [
  { id: 'task-se', title: 'Review process models and answer one exam prompt', meta: 'Software Engineering · 25 min' },
  { id: 'task-daa', title: 'Trace merge sort once without notes', meta: 'Algorithms · 20 min' },
  { id: 'task-dbms', title: 'Write three GROUP BY + HAVING queries', meta: 'DBMS · 25 min' },
  { id: 'task-ai', title: 'Make flashcards for A* search', meta: 'Artificial Intelligence · 15 min' }
];
function getPlannerTasks() { return readStore('plannerTasks', null) ?? starterPlannerTasks; }
function savePlannerTasks(tasks) { writeStore('plannerTasks', tasks); }
function plannerMeta(task) { const subject = getSubject(task.subjectId); return task.meta || `${subject?.title || 'Independent review'} · ${task.duration || 25} min`; }

function getSubject(id) { return subjects.find((subject) => subject.id === id); }
function getModule(subjectId, moduleId) { return getSubject(subjectId)?.modules.find((module) => module.id === moduleId); }
function allModules() { return subjects.flatMap((subject) => subject.modules); }
function isComplete(id) { return hasStored('complete', id); }
function isBookmarked(id) { return hasStored('bookmarks', id); }
function completedCount() { return allModules().filter((module) => isComplete(module.id)).length; }
function percentage(value, total) { return total ? Math.round((value / total) * 100) : 0; }
function firstModule() { return allModules().find((module) => !isComplete(module.id)) || subjects[0].modules[0]; }
function subjectForModule(moduleId) { return subjects.find((subject) => subject.modules.some((module) => module.id === moduleId)); }
function escapeHTML(value) { return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char])); }
function userInitials() { const label = currentUser?.user_metadata?.full_name || currentUser?.email || 'JM'; return label.split(/[\s@]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase(); }
function setAuthMessage(message, good = false) { const node = $('#auth-message'); if (node) { node.textContent = message; node.classList.toggle('good', good); } }
function makeTaskId() { return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

async function loadContentFromDatabase() {
  if (!supabaseClient) return;
  const [{ data: subjectRows, error: subjectError }, { data: moduleRows, error: moduleError }] = await Promise.all([
    supabaseClient.from('subjects').select('*').order('position'),
    supabaseClient.from('modules').select('*').order('position')
  ]);
  if (subjectError || moduleError || !subjectRows?.length || !moduleRows?.length) return;
  const bySubject = new Map();
  moduleRows.forEach((row) => {
    const module = { id: row.id, title: row.title, summary: row.summary, duration: row.duration, ...row.content };
    bySubject.set(row.subject_id, [...(bySubject.get(row.subject_id) || []), module]);
  });
  const loadedSubjects = subjectRows.map((row) => ({ id: row.id, code: row.code, short: row.short, title: row.title, color: row.color, description: row.description, modules: bySubject.get(row.id) || [] })).filter((subject) => subject.modules.length);
  if (loadedSubjects.length) subjects = loadedSubjects;
}
async function loadUserData() {
  if (!supabaseClient || !currentUser) return;
  const [{ data: progressRows }, { data: taskRows }] = await Promise.all([
    supabaseClient.from('study_progress').select('module_id, completed, bookmarked').eq('user_id', currentUser.id),
    supabaseClient.from('planner_tasks').select('id, title, subject_id, duration, completed').eq('user_id', currentUser.id).order('created_at')
  ]);
  if (progressRows) {
    writeStore('complete', progressRows.filter((row) => row.completed).map((row) => row.module_id));
    writeStore('bookmarks', progressRows.filter((row) => row.bookmarked).map((row) => row.module_id));
  }
  if (taskRows) savePlannerTasks(taskRows.map((row) => ({ id: row.id, title: row.title, subjectId: row.subject_id, duration: row.duration, completed: row.completed })));
}
async function syncProgress(moduleId) {
  if (!supabaseClient || !currentUser) return;
  await supabaseClient.from('study_progress').upsert({ user_id: currentUser.id, module_id: moduleId, completed: isComplete(moduleId), bookmarked: isBookmarked(moduleId) }, { onConflict: 'user_id,module_id' });
}
async function syncPlannerTask(task) {
  if (!supabaseClient || !currentUser) return;
  await supabaseClient.from('planner_tasks').upsert({ id: task.id, user_id: currentUser.id, title: task.title, subject_id: task.subjectId || null, duration: Number(task.duration) || 25, completed: Boolean(task.completed) });
}
async function deletePlannerTask(taskId) {
  if (!supabaseClient || !currentUser) return;
  await supabaseClient.from('planner_tasks').delete().eq('id', taskId).eq('user_id', currentUser.id);
}

function iconClass(subject) { return `subject-icon ${subject.color}`; }
function subjectCard(subject) {
  const done = subject.modules.filter((module) => isComplete(module.id)).length;
  return `<button class="subject-card ${subject.color}" data-action="open-subject" data-subject="${subject.id}">
    <div class="${iconClass(subject)}">${subject.short}</div><span class="code">${subject.code}</span><h3>${subject.title}</h3>
    <p>${subject.description}</p><span class="subject-meta">${done}/${subject.modules.length} reviewed →</span>
  </button>`;
}
function updateNavigation() {
  document.querySelectorAll('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.viewTarget === state.view));
  const name = state.view === 'lesson' ? getModule(state.subjectId, state.moduleId)?.title : ({ dashboard: 'Dashboard', subjects: 'My subjects', planner: 'Study plan' }[state.view]);
  $('#breadcrumb').innerHTML = `<span>${state.view === 'lesson' ? getSubject(state.subjectId).code : 'HOME'}</span><b>${escapeHTML(name || 'Dashboard')}</b>`;
  const authButton = $('#auth-button');
  if (authButton) { authButton.textContent = userInitials(); authButton.title = currentUser ? 'Sign out' : (supabaseClient ? 'Log in' : 'Guest mode'); authButton.setAttribute('aria-label', authButton.title); }
}
function renderDashboard() {
  const current = firstModule();
  const currentSubject = subjectForModule(current.id);
  const done = completedCount();
  const progress = percentage(done, allModules().length);
  return `<section class="view">
    <div class="hero"><div class="hero-graphics" aria-hidden="true"><div class="orbit"></div><div class="hero-spark">✦</div></div>
      <div class="hero-copy"><p class="eyebrow">YOUR QUIET CORNER TO LEARN</p><h1>Study with more clarity, not more tabs.</h1><p>Build understanding in focused little blocks: review the idea, practise recalling it, then test yourself. Your progress stays right on this device.</p><div class="hero-cta-row"><button class="button primary" data-action="open-lesson" data-subject="${currentSubject.id}" data-module="${current.id}">Continue studying</button><button class="button ghost" data-view-target="subjects">Browse subjects</button></div></div>
      <aside class="hero-notes"><h3>Today’s mini plan</h3><ol><li>Learn one small concept</li><li>Recall it without notes</li><li>Answer one question</li></ol></aside>
    </div>
    <div class="dashboard-grid">
      <section class="section-card"><div class="card-heading"><h3>Pick up where you left off</h3><button class="text-link" data-view-target="subjects">See all subjects</button></div>
        <div class="continue-card"><div class="${iconClass(currentSubject)}">${currentSubject.short}</div><div><h4>${current.title}</h4><p>${currentSubject.code} · ${current.duration} focused review</p></div><button class="button outline" data-action="open-lesson" data-subject="${currentSubject.id}" data-module="${current.id}">Open</button></div>
        <div class="progress-row"><span>Notebook progress</span><span>${done} of ${allModules().length} packs reviewed</span></div><div class="progress-bar"><span style="width:${progress}%"></span></div>
        <div class="stat-grid"><div class="stat"><strong>${progress}%</strong><span>completed</span></div><div class="stat"><strong>${readStore('bookmarks', []).length}</strong><span>saved topics</span></div><div class="stat"><strong>${done * 18}</strong><span>minutes revised</span></div></div>
      </section>
      <aside class="section-card"><div class="card-heading"><h3>This week</h3><button class="text-link" data-view-target="planner">Plan study</button></div>
        <div class="week-list">
          <div class="week-item"><span class="day-pill done">M</span><div><p>Algorithm analysis</p><small>Completed review</small></div><button class="tiny-check done">✓</button></div>
          <div class="week-item"><span class="day-pill done">T</span><div><p>ER diagrams</p><small>Completed review</small></div><button class="tiny-check done">✓</button></div>
          <div class="week-item"><span class="day-pill today">W</span><div><p>${current.title}</p><small>Next focused session</small></div><button class="tiny-check" data-action="complete" data-module="${current.id}">✓</button></div>
          <div class="week-item"><span class="day-pill">T</span><div><p>Short recall session</p><small>15 minute flashcards</small></div><span></span></div>
        </div><div class="tip-card"><p class="eyebrow">STUDY NOTE</p><p>Finish a lesson by closing the page and writing three things you remember. That tiny retrieval step makes the review stick.</p></div>
      </aside>
    </div>
  </section>`;
}
function renderSubjects() {
  return `<section class="view"><div class="page-heading"><div><p class="eyebrow">COURSE SHELF</p><h1>My subjects</h1><p>Open a subject, choose one focused pack, and turn recognition into recall with the practice tab.</p></div><button class="button soft" data-view-target="planner">Make today’s plan</button></div><div class="subject-grid">${subjects.map(subjectCard).join('')}</div></section>`;
}
function renderSubject(subject) {
  const done = subject.modules.filter((module) => isComplete(module.id)).length;
  return `<section class="view"><button class="back-button" data-view-target="subjects">← Back to all subjects</button>
    <div class="subject-header"><div class="${iconClass(subject)}">${subject.short}</div><div><p class="eyebrow">${subject.code}</p><h1>${subject.title}</h1><p>${subject.description}</p></div></div>
    <div class="progress-row"><span>Subject progress</span><span>${done}/${subject.modules.length} packs reviewed</span></div><div class="progress-bar" style="max-width:520px;margin-bottom:21px"><span style="width:${percentage(done, subject.modules.length)}%"></span></div>
    <div class="module-list">${subject.modules.map((module, index) => `<button class="module-card ${isComplete(module.id) ? 'complete' : ''}" data-action="open-lesson" data-subject="${subject.id}" data-module="${module.id}"><span class="module-number">${isComplete(module.id) ? '✓' : String(index + 1).padStart(2, '0')}</span><span><h3>${module.title}</h3><p>${module.summary}</p></span><span class="module-meta">${module.duration}</span><span class="chev">›</span></button>`).join('')}</div>
  </section>`;
}
function renderOverview(module) {
  return `<div class="lesson-content"><p class="content-intro">${module.overview}</p><div class="key-grid">${module.ideas.map((idea) => `<article class="key-card"><strong>${idea.term}</strong><p>${idea.text}</p></article>`).join('')}</div><section class="answer-frame"><p class="eyebrow">EXAM ANSWER FRAME</p><p>${module.frame}</p></section><section class="worked-example"><h3>Make it concrete</h3><p>${module.example}</p></section><div class="remember"><span>✦</span><p><strong>Remember:</strong> ${module.remember}</p></div></div>`;
}
function renderPractice(module) {
  const quizKey = `quiz-${module.id}`;
  const answered = readStore(quizKey, null);
  return `<div class="lesson-content"><div class="practice-grid"><section class="quiz-card"><p class="eyebrow">QUICK SELF-CHECK</p><h3>${module.quiz.question}</h3><div class="quiz-options">${module.quiz.options.map((option, index) => { const outcome = answered === null ? '' : (index === module.quiz.answer ? 'correct' : index === answered ? 'wrong' : ''); return `<button class="quiz-option ${outcome}" data-action="answer-quiz" data-module="${module.id}" data-answer="${index}" ${answered !== null ? 'disabled' : ''}>${String.fromCharCode(65 + index)}. ${option}</button>`; }).join('')}</div><p class="quiz-feedback">${answered === null ? 'Choose an answer before checking your notes.' : (answered === module.quiz.answer ? `Correct — ${module.quiz.feedback}` : `Not quite — ${module.quiz.feedback}`)}</p></section>
  <section class="prompt-card"><p class="eyebrow">EXAM PRACTICE</p><h3>Try a written answer</h3><p>Generate a question, then give yourself 8–10 minutes to structure the answer from memory.</p><div class="prompt-output ${readStore(`prompt-${module.id}`, false) ? '' : 'empty'}">${readStore(`prompt-${module.id}`, false) ? module.prompt : 'Your exam-style prompt will appear here.'}</div><button class="button soft" style="margin-top:12px" data-action="show-prompt" data-module="${module.id}">${readStore(`prompt-${module.id}`, false) ? 'Show again' : 'Generate prompt'}</button></section></div></div>`;
}
function renderFlashcards(module) {
  const index = Math.min(state.flashIndex, module.flashcards.length - 1);
  const card = module.flashcards[index];
  const flipped = readStore(`flip-${module.id}`, false);
  return `<div class="lesson-content flashcard-area"><p class="flashcard-counter">Card ${index + 1} of ${module.flashcards.length}</p><div class="flashcard ${flipped ? 'flipped' : ''}" data-action="flip-card" data-module="${module.id}" role="button" tabindex="0" aria-label="Flip flashcard"><div class="flashcard-inner"><div class="flashcard-front"><small>QUESTION</small><p>${card.front}</p></div><div class="flashcard-back"><small>ANSWER</small><p>${card.back}</p></div></div></div><p class="flashcard-hint">Tap the card to reveal the answer.</p><div class="flash-controls"><button class="button outline" data-action="previous-card" ${index === 0 ? 'disabled' : ''}>← Previous</button><button class="button soft" data-action="next-card" ${index === module.flashcards.length - 1 ? 'disabled' : ''}>Next →</button></div></div>`;
}
function renderLesson(subject, module) {
  const tabContent = state.tab === 'overview' ? renderOverview(module) : state.tab === 'practice' ? renderPractice(module) : renderFlashcards(module);
  return `<section class="view"><button class="back-button" data-action="open-subject" data-subject="${subject.id}">← Back to ${subject.title}</button><div class="lesson-layout"><aside class="lesson-sidebar"><p class="eyebrow">${subject.code}</p><h4>Study packs</h4><div class="lesson-nav">${subject.modules.map((item, index) => `<button class="${item.id === module.id ? 'current' : ''} ${isComplete(item.id) ? 'completed' : ''}" data-action="open-lesson" data-subject="${subject.id}" data-module="${item.id}">${index + 1}. ${item.title}</button>`).join('')}</div></aside>
  <article class="lesson-paper"><header class="lesson-top"><div><p class="eyebrow">${subject.code} · ${module.duration} FOCUS PACK</p><h1>${module.title}</h1><p>${module.summary}</p></div><button class="bookmark-button ${isBookmarked(module.id) ? 'saved' : ''}" data-action="bookmark" data-module="${module.id}" aria-label="Save this topic" title="Save this topic">${isBookmarked(module.id) ? '★' : '☆'}</button></header><div class="lesson-tabs"><button class="lesson-tab ${state.tab === 'overview' ? 'active' : ''}" data-action="lesson-tab" data-tab="overview">Learn</button><button class="lesson-tab ${state.tab === 'practice' ? 'active' : ''}" data-action="lesson-tab" data-tab="practice">Practise</button><button class="lesson-tab ${state.tab === 'flashcards' ? 'active' : ''}" data-action="lesson-tab" data-tab="flashcards">Flashcards</button></div>${tabContent}<footer class="lesson-footer"><button class="button" data-action="open-subject" data-subject="${subject.id}">All study packs</button><button class="button ${isComplete(module.id) ? 'done' : ''}" data-action="complete" data-module="${module.id}">${isComplete(module.id) ? '✓ Marked reviewed' : 'Mark as reviewed'}</button></footer></article></div></section>`;
}
function formatTimer(seconds) { return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; }
function renderPlanner() {
  const taskCount = plannerTasks.filter((task) => hasStored('tasks', task.id)).length;
  return `<section class="view"><div class="page-heading"><div><p class="eyebrow">MAKE SPACE FOR DEEP WORK</p><h1>Your study plan</h1><p>Keep the next session small and visible. Check off what you truly finish; this plan is saved in your browser.</p></div></div><div class="planner-grid"><section class="planner-card"><h3>Today’s short list</h3><p>${taskCount}/${plannerTasks.length} tasks complete. A realistic plan leaves room to think, not just to tick boxes.</p><div class="task-list">${plannerTasks.map((task) => `<div class="task ${hasStored('tasks', task.id) ? 'complete' : ''}"><button class="task-toggle" data-action="task" data-task="${task.id}" aria-label="Toggle task">✓</button><div><p>${task.title}</p><small>${task.meta}</small></div><span></span></div>`).join('')}</div></section><aside class="planner-card timer"><p class="eyebrow">FOCUS TIMER</p><h3>One quiet block</h3><p>Use 25 minutes for a single study pack.</p><div class="timer-clock" id="timer-clock">${formatTimer(timerSeconds)}</div><div class="timer-actions"><button class="button primary" data-action="timer-toggle">${timerRunning ? 'Pause' : 'Start focus'}</button><button class="button ghost" data-action="timer-reset">Reset</button></div><div class="mini-note">Tip: Put the question or code you are working on in view before you start. A clear next action is the best distraction filter.</div></aside></div></section>`;
}
function renderCustomPlanner() {
  const tasks = getPlannerTasks();
  const taskCount = tasks.filter((task) => task.completed).length;
  const subjectOptions = subjects.map((subject) => `<option value="${subject.id}">${subject.code} · ${subject.title}</option>`).join('');
  return `<section class="view"><div class="page-heading"><div><p class="eyebrow">MAKE SPACE FOR DEEP WORK</p><h1>Your study plan</h1><p>Build a realistic plan around your own priorities. ${currentUser ? 'Your tasks are synced to your account.' : 'In guest mode, tasks are saved on this device.'}</p></div></div><div class="planner-grid"><section class="planner-card"><h3>My tasks</h3><p>${taskCount}/${tasks.length} tasks complete. Add as many small, focused sessions as you need.</p><form class="planner-form" id="planner-form"><input id="planner-title" name="title" maxlength="110" required placeholder="e.g. Revise normalisation examples" aria-label="Task title" /><select id="planner-subject" name="subject" aria-label="Subject"><option value="">Independent review</option>${subjectOptions}</select><input id="planner-duration" name="duration" type="number" min="5" max="240" value="25" aria-label="Minutes" /><button class="button soft" type="submit">Add task</button></form><div class="task-list">${tasks.length ? tasks.map((task) => `<div class="task ${task.completed ? 'complete' : ''}"><button class="task-toggle" data-action="task" data-task="${task.id}" aria-label="Toggle task">✓</button><div><p>${escapeHTML(task.title)}</p><small>${escapeHTML(plannerMeta(task))}</small></div><button class="task-delete" data-action="delete-task" data-task="${task.id}" aria-label="Delete task" title="Delete task">×</button></div>`).join('') : '<div class="task-empty">Your plan is clear. Add one small task to begin.</div>'}</div></section><aside class="planner-card timer"><p class="eyebrow">FOCUS TIMER</p><h3>One quiet block</h3><p>Use 25 minutes for a single study pack.</p><div class="timer-clock" id="timer-clock">${formatTimer(timerSeconds)}</div><div class="timer-actions"><button class="button primary" data-action="timer-toggle">${timerRunning ? 'Pause' : 'Start focus'}</button><button class="button ghost" data-action="timer-reset">Reset</button></div><div class="mini-note">Tip: Put the question or code you are working on in view before you start. A clear next action is the best distraction filter.</div></aside></div></section>`;
}
function renderLogin() {
  const signup = authMode === 'signup';
  const authForm = supabaseClient ? `<form class="auth-form" id="auth-form">${signup ? '<label>YOUR NAME<input name="name" autocomplete="name" maxlength="60" placeholder="What should we call you?" required /></label>' : ''}<label>EMAIL ADDRESS<input name="email" type="email" autocomplete="email" placeholder="you@example.com" required /></label><label>PASSWORD<input name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="8" placeholder="At least 8 characters" required /></label><button class="button" type="submit">${signup ? 'Create my notebook' : 'Log in to my notebook'}</button></form><button class="auth-toggle" data-action="toggle-auth">${signup ? 'Already have an account? Log in' : 'New here? Create a free account'}</button>` : `<p class="auth-message good">Database keys have not been added yet. You can still explore the complete interface as a guest.</p><button class="button guest-button" data-action="guest">Continue in guest mode</button>`;
  return `<section class="login-page"><div class="login-card"><aside class="login-intro"><p class="eyebrow">THE DIGITAL NOTEBOOK</p><h1>Your calm place to study, recall, and grow.</h1><p>Keep every review session, saved concept, and custom study task in one focused space.</p><div class="login-steps"><div class="login-step"><span>1</span> Learn in small, clear study packs</div><div class="login-step"><span>2</span> Test yourself with practice and flashcards</div><div class="login-step"><span>3</span> Keep a study plan that is genuinely yours</div></div><div class="hero-graphics" aria-hidden="true"><div class="orbit"></div><div class="hero-spark">✦</div></div>${supabaseClient ? '<span class="db-ready">Your progress is private and synced</span>' : ''}</aside><main class="auth-panel"><h2>${supabaseClient ? (signup ? 'Create your account' : 'Welcome back') : 'Preview the notebook'}</h2><p>${supabaseClient ? (signup ? 'Create an account to keep your planner, progress, and saved topics on every device.' : 'Log in to continue where you left off.') : 'Connect Supabase when you are ready to switch on database storage and individual accounts.'}</p>${authForm}<p class="auth-message" id="auth-message"></p></main></div></section>`;
}
function render() {
  clearTimerIfNeeded();
  document.body.classList.toggle('auth-view', state.view === 'login');
  if (state.view === 'login') app.innerHTML = renderLogin();
  else if (state.view === 'dashboard') app.innerHTML = renderDashboard();
  else if (state.view === 'subjects') app.innerHTML = renderSubjects();
  else if (state.view === 'subject') app.innerHTML = renderSubject(getSubject(state.subjectId));
  else if (state.view === 'lesson') app.innerHTML = renderLesson(getSubject(state.subjectId), getModule(state.subjectId, state.moduleId));
  else if (state.view === 'planner') app.innerHTML = renderCustomPlanner();
  updateNavigation();
  if (state.view === 'planner' && timerRunning) startTimerLoop();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function go(view, subjectId = null, moduleId = null) { state.view = view; state.subjectId = subjectId; state.moduleId = moduleId; state.tab = 'overview'; state.flashIndex = 0; render(); closeMenu(); }
function clearTimerIfNeeded() { if ((state.view !== 'planner' || !timerRunning) && timerHandle) { clearInterval(timerHandle); timerHandle = null; } }
function startTimerLoop() { if (timerHandle) return; timerHandle = setInterval(() => { if (timerSeconds > 0) { timerSeconds -= 1; const clock = $('#timer-clock'); if (clock) clock.textContent = formatTimer(timerSeconds); } else { timerRunning = false; clearInterval(timerHandle); timerHandle = null; if (state.view === 'planner') render(); } }, 1000); }
function closeMenu() { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show'); }
async function submitAuth(form) {
  if (!supabaseClient) return;
  const values = new FormData(form);
  const email = String(values.get('email') || '').trim();
  const password = String(values.get('password') || '');
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  setAuthMessage('');
  const result = authMode === 'signup'
    ? await supabaseClient.auth.signUp({ email, password, options: { data: { full_name: String(values.get('name') || '').trim() } } })
    : await supabaseClient.auth.signInWithPassword({ email, password });
  submit.disabled = false;
  if (result.error) { setAuthMessage(result.error.message); return; }
  if (!result.data.session) { setAuthMessage('Check your email to confirm your account, then return here to log in.', true); return; }
  currentUser = result.data.user;
  await loadUserData();
  go('dashboard');
}
async function signOut() {
  if (supabaseClient) await supabaseClient.auth.signOut();
  currentUser = null;
  writeStore('complete', []); writeStore('bookmarks', []); writeStore('plannerTasks', []);
  state.view = 'login'; render();
}
async function initialiseApp() {
  document.body.classList.toggle('sidebar-collapsed', Boolean(readStore('sidebarCollapsed', false)));
  app.innerHTML = '<div class="empty-state"><h3>Opening your notebook…</h3><p>Preparing your study space.</p></div>';
  if (supabaseClient) {
    const { data } = await supabaseClient.auth.getUser();
    currentUser = data?.user || null;
    await loadContentFromDatabase();
    if (currentUser) await loadUserData();
    state.view = currentUser ? 'dashboard' : 'login';
    supabaseClient.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user && session.user.id !== currentUser?.id) { currentUser = session.user; await loadUserData(); state.view = 'dashboard'; render(); }
      if (event === 'SIGNED_OUT') { currentUser = null; state.view = 'login'; render(); }
    });
  } else {
    state.view = 'login';
  }
  render();
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('button, [role="button"]');
  if (!target) return;
  if (target.dataset.viewTarget) return go(target.dataset.viewTarget);
  const action = target.dataset.action;
  if (!action) return;
  if (action === 'toggle-sidebar') { const collapsed = document.body.classList.toggle('sidebar-collapsed'); writeStore('sidebarCollapsed', collapsed); return; }
  if (action === 'auth') { if (currentUser) { void signOut(); } else { state.view = 'login'; render(); } return; }
  if (action === 'guest') return go('dashboard');
  if (action === 'toggle-auth') { authMode = authMode === 'signin' ? 'signup' : 'signin'; return render(); }
  if (action === 'open-subject') return go('subject', target.dataset.subject);
  if (action === 'open-lesson') return go('lesson', target.dataset.subject, target.dataset.module);
  if (action === 'lesson-tab') { state.tab = target.dataset.tab; state.flashIndex = 0; writeStore(`flip-${state.moduleId}`, false); return render(); }
  if (action === 'bookmark') { toggleInStore('bookmarks', target.dataset.module); void syncProgress(target.dataset.module); return render(); }
  if (action === 'complete') { toggleInStore('complete', target.dataset.module); void syncProgress(target.dataset.module); return render(); }
  if (action === 'answer-quiz') { writeStore(`quiz-${target.dataset.module}`, Number(target.dataset.answer)); return render(); }
  if (action === 'show-prompt') { writeStore(`prompt-${target.dataset.module}`, true); return render(); }
  if (action === 'flip-card') { writeStore(`flip-${target.dataset.module}`, !readStore(`flip-${target.dataset.module}`, false)); return render(); }
  if (action === 'next-card') { state.flashIndex += 1; writeStore(`flip-${state.moduleId}`, false); return render(); }
  if (action === 'previous-card') { state.flashIndex -= 1; writeStore(`flip-${state.moduleId}`, false); return render(); }
  if (action === 'task') { const tasks = getPlannerTasks(); const task = tasks.find((item) => item.id === target.dataset.task); if (task) { task.completed = !task.completed; savePlannerTasks(tasks); void syncPlannerTask(task); } return render(); }
  if (action === 'delete-task') { const tasks = getPlannerTasks(); savePlannerTasks(tasks.filter((item) => item.id !== target.dataset.task)); void deletePlannerTask(target.dataset.task); return render(); }
  if (action === 'timer-toggle') { timerRunning = !timerRunning; return render(); }
  if (action === 'timer-reset') { timerSeconds = 25 * 60; timerRunning = false; return render(); }
});
document.addEventListener('keydown', (event) => { if (event.key === 'Enter' && event.target.matches('.flashcard')) event.target.click(); });
document.addEventListener('submit', (event) => {
  if (event.target.id === 'planner-form') {
    event.preventDefault();
    const form = new FormData(event.target); const title = String(form.get('title') || '').trim();
    if (!title) return;
    const task = { id: makeTaskId(), title, subjectId: String(form.get('subject') || ''), duration: Number(form.get('duration')) || 25, completed: false };
    const tasks = getPlannerTasks(); savePlannerTasks([...tasks, task]); void syncPlannerTask(task); render(); return;
  }
  if (event.target.id === 'auth-form') { event.preventDefault(); void submitAuth(event.target); }
});
$('#open-menu').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('show'); });
$('#close-menu').addEventListener('click', closeMenu);
$('#scrim').addEventListener('click', closeMenu);

const searchInput = $('#global-search');
const searchResults = $('#search-results');
function renderSearch(query) {
  const term = query.trim().toLowerCase();
  if (!term) { searchResults.classList.remove('show'); searchResults.innerHTML = ''; return; }
  const matches = subjects.flatMap((subject) => subject.modules.map((module) => ({ subject, module }))).filter(({ subject, module }) => `${subject.title} ${subject.code} ${module.title} ${module.summary}`.toLowerCase().includes(term)).slice(0, 6);
  searchResults.innerHTML = matches.length ? matches.map(({ subject, module }) => `<button class="search-result" data-subject="${subject.id}" data-module="${module.id}" role="option"><strong>${module.title}</strong><small>${subject.code} · ${subject.title}</small></button>`).join('') : '<div class="search-result"><strong>No matching study packs</strong><small>Try a subject, topic, or keyword.</small></div>';
  searchResults.classList.add('show');
}
searchInput.addEventListener('input', (event) => renderSearch(event.target.value));
searchInput.addEventListener('focus', (event) => renderSearch(event.target.value));
searchResults.addEventListener('click', (event) => { const result = event.target.closest('.search-result[data-module]'); if (!result) return; searchInput.value = ''; searchResults.classList.remove('show'); go('lesson', result.dataset.subject, result.dataset.module); });
document.addEventListener('click', (event) => { if (!event.target.closest('.search-box')) searchResults.classList.remove('show'); });

initialiseApp();
