/** A short, self-contained sample paper used by the "Try Demo" button on the landing page. */
export const DEMO_PAPER_NAME = "demo-attention-graph-networks.pdf";
export const DEMO_PAPER_PAGES = 8;

export const DEMO_PAPER_TEXT = `Graph Attention Networks for Scientific Literature Understanding

Abstract
We present GAT-Sci, a graph attention framework for understanding scientific literature. Research papers are converted into heterogeneous graphs whose nodes are concepts, methods, datasets and citations, and whose edges encode textual and bibliographic relations. A multi-head attention encoder learns contextual node representations that are used for three downstream tasks: concept extraction, research-gap detection and citation intent classification. On three public benchmarks, GAT-Sci improves macro-F1 by 4.6 points over a strong transformer baseline while using 38% fewer parameters.

1. Introduction
The volume of published research has grown faster than any individual researcher's ability to read it. Automated systems that can read a paper and expose its structure -- what problem it solves, what method it introduces, which datasets it evaluates on and what remains open -- are therefore increasingly valuable. Existing systems treat a paper as a flat sequence of tokens, which discards the relational structure that scientists actually reason about.

2. Related Work
Prior work falls into three groups: (i) sequence models such as SciBERT and SPECTER that embed abstracts; (ii) citation-graph models such as GraphSAGE applied to citation networks; and (iii) information-extraction pipelines using spaCy-style rule and statistical taggers. None of these jointly model intra-document semantics and inter-document citation structure.

3. Methodology
The pipeline has five stages. First, PDF parsing produces a section-aware plain-text representation. Second, an entity tagger extracts candidate concepts, methods, datasets and metrics. Third, a graph builder connects entities with typed edges: uses, evaluated-on, compared-with, extends and cites. Fourth, a three-layer graph attention encoder with eight attention heads per layer produces 256-dimensional node embeddings. Fifth, task-specific heads perform classification. Training uses AdamW with a learning rate of 2e-5, batch size 16, and early stopping on validation macro-F1.

4. Datasets
We evaluate on three datasets. SciERC contains 500 annotated abstracts with entity and relation labels. SciCite contains 11,020 citation contexts with three intent labels. S2ORC-Gap is our own annotation of 1,200 papers where domain experts marked explicitly stated limitations and future work.

5. Results
GAT-Sci reaches 78.4 macro-F1 on SciERC compared with 73.8 for SciBERT and 71.2 for a BiLSTM-CRF baseline. On SciCite it reaches 86.1 macro-F1 versus 84.0 for SciBERT. On S2ORC-Gap it reaches 69.5 F1 versus 62.9 for the best baseline. Ablating the typed edges costs 3.1 F1; ablating multi-head attention costs 2.4 F1. Inference takes 120 ms per paper on a single T4 GPU.

6. Contributions
Our contributions are: (1) a heterogeneous graph formulation of a research paper that unifies intra-document and citation structure; (2) a parameter-efficient graph attention encoder; (3) S2ORC-Gap, a new expert-annotated dataset for research-gap detection; and (4) an open-source implementation.

7. Limitations and Future Work
The system depends on the quality of PDF parsing and degrades on scanned documents without an OCR stage. It is evaluated only on English computer-science papers. Future work includes multilingual training, incorporating figures and tables into the graph, and extending gap detection to implicitly stated limitations.

8. Conclusion
Modelling a paper as a typed graph and encoding it with attention yields consistent gains across extraction, classification and gap-detection tasks, suggesting that relational structure is an underused signal in scientific document understanding.

Keywords: graph attention networks, scientific literature, knowledge graph, information extraction, research gap detection, citation intent.`;
