# Phase 00 · Generative AI and LLM basics

Week 0. Everything to study in this phase, week by week: goals, lessons in study order, practice and self-check. To tick lessons and take the quizzes, open this same content in [`web/`](../web/).

---

## Week 0 · What generative AI and LLMs are

**Goals:** explain what generative AI is and which kinds exist; describe how an LLM turns a prompt into text; tell apart the main types of LLM; choose between prompting, RAG, fine-tuning and agents.

**Time budget:** about 7.5 hours (about 5.5 h of reading and video, about 2 h of hands-on work). Each goal starts with a short explanation, followed by resources in study order. Items marked *optional* are for going deeper. The four case studies add about 5 hours. The research assignments are optional. If you already know this, take the week quiz and go straight to week 1.

| Day | Block | Hours |
|---|---|---|
| 1 | Goal 1: generative AI and its types | 1 |
| 2 | Goal 2: how an LLM works | 2.5 |
| 3 | Goal 3: types of LLM | 2.5 |
| 4 | Goal 4: using an LLM, and its limits | 1.5 |

All links checked on 2026-12-11.

---

### Goal 1 · Generative AI and its types

Generative AI is the set of models that **create new content** (text, images, audio, video, code) instead of only labelling or scoring content that already exists. A spam filter *classifies* an email. A generative model *writes* one.

Each term in this list is a part of the one before it:

1. **Artificial intelligence:** any technique that makes a machine do tasks we associate with intelligence, including hand-written rules.
2. **Machine learning:** the machine learns the rules from data instead of being given them.
3. **Deep learning:** machine learning with neural networks of many layers.
4. **Generative AI:** deep learning models trained to produce new content.
5. **Large language models (LLMs):** generative models of text. They are the part of generative AI this repo is about.

#### Types by what they produce

| Output | What it does | Examples |
|---|---|---|
| Text and code | Chat, summaries, translation, programming | GPT, Claude, Gemini, Llama, Qwen, Mistral |
| Images | Creates or edits pictures from a description | Stable Diffusion, FLUX, Midjourney |
| Audio | Speech from text, music, voices | ElevenLabs, Suno |
| Video | Short clips from text or an image | Sora, Veo |
| Several at once (multimodal) | Takes or produces more than one kind, e.g. reads an image and answers in text | GPT, Gemini, Qwen-VL |

#### Types by how they generate

| Family | Idea | Typical use |
|---|---|---|
| Autoregressive transformer | Produces one token at a time, each one based on all the previous ones | Text and code: almost every LLM |
| Diffusion | Starts from noise and removes it step by step until an image appears | Images, video, audio |
| GAN | A generator tries to fool a discriminator that looks for fakes | Faces and images, before diffusion took over |
| VAE | Compresses data into a small space and generates by decoding points of it | Today, mostly a component inside image models |

| # | Resource | Type | Why read it | Time |
|---|---|---|---|---|
| 1 | [Introduction to Generative AI](https://www.youtube.com/watch?v=G2fqAlgmoPo) (Google Cloud Tech) | Video | Places generative AI within AI and machine learning, and compares generative with discriminative models. | 22 min |
| 2 | [What is generative AI?](https://www.ibm.com/think/topics/generative-ai) (IBM) | Article | Overview of how it works, model families, uses and risks. | 20 min |
| 3 | [But how do AI images and videos actually work?](https://www.youtube.com/watch?v=iv-5mZ_9CPY) (Welch Labs for 3Blue1Brown) | Video, optional | Diffusion explained visually. Useful to see how different it is from an LLM. | 37 min |
| 4 | [What are diffusion models?](https://lilianweng.github.io/posts/2021-07-11-diffusion-models/) (Lilian Weng) | Article, optional | The mathematics behind diffusion. | 45 min |

**Practice (15 min):** list five AI products you use. For each one, write down whether it is generative, what it produces and which family it probably belongs to. Include at least one that is *not* generative, such as a recommender or a spam filter.

#### Case study · Which projects need generative AI? (60 min)

You advise an insurance company. Its board wants "AI in everything" and has approved six projects. Your job is to say which technique fits each one before anybody signs a contract.

| Project | What they have |
|---|---|
| A. Send each incoming email to one of 12 departments | 40,000 past emails, each labelled with its department |
| B. Draft replies to customers, which an employee reviews | 5,000 good replies and the style guide |
| C. Estimate the probability that a claim is fraudulent | 200,000 past claims with 30 numeric fields and the outcome |
| D. Extract 15 fields from scanned invoices of many suppliers | 3,000 invoices, 300 of them checked by hand |
| E. Calculate the price of a policy from the published tariff | The tariff, with all its rules |
| F. Create images for an advertising campaign | A brief and the brand guidelines |

**Tasks:**

1. Choose one technique per project: written rules, classical machine learning, a text classifier, an LLM, a multimodal model or an image model. Justify each choice in two sentences.
2. Name the simplest alternative to each generative choice, so the company can check whether the model is worth its cost.
3. For each project, write down the worst mistake it could make and who would be harmed.
4. Order the six projects by what you would start first, and explain the order.
5. Write a one-page memo to the board with a table and a recommendation.

**A good answer:**

- Rejects generative AI where the output must be exact or is just a number.
- Gives every project a metric and a baseline, not only a technique.
- Proposes human review where a mistake affects a customer.
- Can be understood by a director with no technical background.

<details>
<summary>Model answer</summary>

| Project | Technique | Why |
|---|---|---|
| A | Text classifier | There are 40,000 labels and 12 fixed outputs. It is cheaper, faster and easier to measure than an LLM. A zero-shot LLM is a useful baseline. |
| B | LLM with review | The output is new text. Start with prompting, using the style guide and some good replies as examples. |
| C | Classical machine learning, e.g. gradient boosting | Numeric table with a known outcome. It also lets you explain which fields weighed most. |
| D | Multimodal model, or OCR plus an LLM | The layouts vary too much for rules. Validate totals and dates with code, and use the 300 checked invoices to measure errors per field. |
| E | Written rules | The tariff already defines the exact result. A model would only add errors. |
| F | Image model | New visual content. Check usage rights and review every image before publishing. |

**Order:** A first, because it has labels, a clear metric and little risk: a misrouted email is corrected by forwarding it. Then B and D, with review. C needs care, because it can accuse an honest customer. E is ordinary software and F does not affect the core business.

**Worst mistakes:** C wrongly blocks a legitimate claim. B promises cover that the policy does not include. D records the wrong amount.

</details>

#### Research · Do you need an LLM to classify text? (3 h)

**Question:** on a public classification dataset, how much accuracy does a zero-shot LLM gain or lose against a simple model trained on labels, and at what cost?

**Hypothesis to test:** with enough labels, TF-IDF with logistic regression gets close to the LLM or beats it, at a tiny fraction of the time per text. With few labels, the LLM wins.

**Tasks:**

1. Choose a dataset with at least four classes, such as AG News, and set aside 500 test texts that you never use for tuning.
2. Train TF-IDF with logistic regression on 50, 500 and 5,000 labelled texts.
3. Classify the same 500 texts with a small local LLM, using one fixed prompt written before you look at the test results.
4. Measure accuracy with its 95% confidence interval, and the time per text of each option.
5. Draw accuracy against the number of labels, with the LLM as a horizontal line. Write one page: question, method, result, limits.

**A good answer:**

- Compares both models on exactly the same texts.
- Reports the interval. With 500 texts and 90% accuracy it is about ±2.6 points, so a 1-point difference proves nothing.
- States the model, its version, the prompt and the random seed, so that others can repeat it.
- Mentions that the LLM may have seen a public dataset during training.

---

### Goal 2 · How an LLM turns a prompt into text

An LLM does one thing: given some text, it **predicts the next token**. A whole answer is that prediction repeated hundreds of times.

```
prompt -> tokens -> transformer -> probability of every possible next token
                        ^                              |
                        |                        pick one token
                        +------ append it to the text -+
```

- **Token:** the unit the model reads and writes, a word or a piece of one. In English a token is about 4 characters, or 0.75 words. Other languages usually need more tokens for the same text. APIs charge per token, and this repo measures everything per token.
- **Embedding:** the list of numbers that represents a token inside the model. Tokens with related meanings get similar numbers.
- **Attention:** the mechanism that lets each token use information from the earlier ones. It is how the model knows what "it" refers to in a sentence.
- **Parameters (weights):** the numbers learned in training. "8B" means 8 billion of them.
- **Context window:** the most tokens the model can handle at once, counting the prompt and the answer.

#### Choosing the next token

The model returns a probability for every token in its vocabulary. The sampling settings decide how one is picked:

| Setting | Effect |
|---|---|
| `temperature` | Near 0 it almost always picks the most likely token. Higher values give more varied and less predictable text. |
| `top_p` | Only considers the most likely tokens that together reach probability *p*. |
| `top_k` | Only considers the *k* most likely tokens. |
| `max_tokens` | Limits the length of the answer. |

#### Why this matters for serving

Reading the prompt (**prefill**) is done in one go, in parallel. Writing the answer (**decode**) goes token by token, because each token depends on the one before. Nearly everything in week 1 follows from that difference.

| # | Resource | Type | Why read it | Time |
|---|---|---|---|---|
| 1 | [Large Language Models explained briefly](https://www.youtube.com/watch?v=LPZh9BOjkQs) (3Blue1Brown) | Video | The best short introduction to next-token prediction, training and attention. | 8 min |
| 2 | [Transformers, the tech behind LLMs](https://www.youtube.com/watch?v=wjZofJX0v4M) (3Blue1Brown, chapter 5) | Video | Follows a text through the model: tokens, embeddings, layers and the final probabilities. | 27 min |
| 3 | [Attention in transformers, step-by-step](https://www.youtube.com/watch?v=eMlx5fFNoYc) (3Blue1Brown, chapter 6) | Video | Queries, keys and values. The keys and values are what the KV-cache stores in week 1. | 26 min |
| 4 | [Transformer Explainer](https://poloclub.github.io/transformer-explainer/) (Georgia Tech) | Tool | A small GPT-2 running in your browser. Change the text and the temperature and watch the probabilities move. | 20 min |
| 5 | [Tiktokenizer](https://tiktokenizer.vercel.app/) | Tool | See how a text is split into tokens by different models. | 10 min |
| 6 | [How to generate text](https://huggingface.co/blog/how-to-generate) (Hugging Face) | Article | Greedy search, beam search, temperature, top-k and top-p with examples. | 25 min |
| 7 | [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/) (Jay Alammar) | Article, optional | The classic visual explanation of the original architecture. | 40 min |
| 8 | [Attention Is All You Need](https://arxiv.org/abs/1706.03762) (Vaswani et al., 2017) | Paper, optional | The paper that introduced the transformer. | 60 min |

**Practice (30 min):**

1. Paste the same paragraph in English and in Spanish into Tiktokenizer and compare the number of tokens.
2. In Transformer Explainer, set the temperature to its lowest and highest values and write down how the probability of the first token changes.
3. Explain in your own words why an answer of 500 tokens needs 500 passes through the model, while a 500-token prompt does not.

#### Case study · Cut an LLM bill without hurting quality (75 min)

Your company pays for a support assistant by the token. Finance wants to know where the money goes and how to reduce it. These are the figures for a month (prices are illustrative):

| Data | Value |
|---|---|
| Conversations per month | 20,000 |
| Turns per conversation | 6 |
| System prompt, sent on every turn | 800 tokens |
| Each user message | 60 tokens |
| Each answer | 200 tokens |
| Input price | 1 USD per million tokens |
| Output price | 4 USD per million tokens |

On every turn the application sends the system prompt, all the previous messages and answers, and the new message.

**Tasks:**

1. Calculate the input and output tokens of one conversation, turn by turn.
2. Calculate the monthly bill, and how much of it is input.
3. Estimate the saving of each measure on its own: (a) keep only the last two exchanges, (b) cut the system prompt to 400 tokens, (c) limit answers to 120 tokens.
4. Calculate the saving with all three. Explain why it is not the sum of the three.
5. Say what each measure could break and how you would detect it before applying it to everybody.
6. Write the recommendation for finance in half a page.

**A good answer:**

- Notices that the history is sent again on every turn, so cost grows faster than the number of turns.
- Shows the formula, so that finance can change the prices.
- Proposes testing each change on a set of real conversations before release.

<details>
<summary>Model answer</summary>

**One conversation.** Turn *k* sends 800 + 60 + 260 × (*k* − 1) input tokens. Over six turns that is 4,800 of system prompt, 360 of new messages and 3,900 of history: **9,060 input** and **1,200 output** tokens.

**Monthly bill:** 181.2 million input tokens (181.20 USD) and 24 million output tokens (96 USD), **277.20 USD** in total. Input is 65% of it.

| Measure | Input per conversation | Output per conversation | Bill | Saving |
|---|---|---|---|---|
| None | 9,060 | 1,200 | 277.20 USD | |
| (a) Last two exchanges | 7,500 | 1,200 | 246.00 USD | 11% |
| (b) System prompt of 400 | 6,660 | 1,200 | 229.20 USD | 17% |
| (c) Answers of 120 | 7,860 | 720 | 214.80 USD | 23% |
| All three | 4,380 | 720 | 145.20 USD | 48% |

The three savings add up to 51%, not 48%, because (a) and (c) both shrink the history and part of their effect is the same.

**Risks:** (a) the assistant forgets what the user said at the start. (b) A rule that mattered disappears. (c) Answers are cut off or incomplete: ask for brevity in the prompt as well, do not rely only on `max_tokens`. Compare resolution rate and repeated questions before and after.

**Recommendation:** start with (c), which saves the most and is easy to undo, then (b). Leave (a) for last, because it is the one that saves least and the one most likely to be noticed. Also ask whether the provider discounts repeated prefixes: the system prompt is identical in every call.

</details>

#### Research · How many more tokens does Spanish need than English? (2 h)

**Question:** for the same content, how many tokens does each language use, and does the gap depend on the tokenizer?

**Hypothesis to test:** Spanish needs more tokens than English with every tokenizer, and the gap is smaller in recent multilingual models.

**Tasks:**

1. Gather 30 paragraphs with an official translation, such as the articles of the Universal Declaration of Human Rights, in English, Spanish and one more language.
2. Count the tokens of each paragraph with at least three tokenizers, including an old one such as GPT-2's.
3. Calculate the ratio against English *for each paragraph*, then its median and quartiles.
4. Draw the ratios by language and tokenizer.
5. Translate the result into money and speed: what does it mean for a bill, and for the time a user waits for the same answer?

**A good answer:**

- Compares paragraph by paragraph, not only the totals.
- Shows the spread as well as the median.
- Notes that a translation can be longer simply because the language is, and compares characters too.
- Publishes the script and the version of each tokenizer.

---

### Goal 3 · Types of LLM

"LLM" covers models that behave very differently. These are the four questions to ask about any of them.

#### 1. How far was it trained?

| Type | Training | Behaviour |
|---|---|---|
| Base | **Pretraining** only: predicting the next token over a huge amount of text | Continues text. It does not reliably answer questions or follow orders. |
| Instruct or chat | Base + **fine-tuning** on instructions + **preference tuning** (RLHF, DPO) | Follows instructions and holds a conversation. The usual choice to deploy. |
| Reasoning | Instruct + further training, usually with reinforcement learning, to work through a problem before answering | Better at mathematics, code and planning. Writes many more tokens, so each answer is slower and costs more. |

#### 2. What is its architecture?

| Type | What it is good at | Examples |
|---|---|---|
| Decoder-only | Generating text. Almost every current LLM. | GPT, Llama, Qwen, Mistral |
| Encoder-only | Understanding text: classification, search, embeddings. Does not write. | BERT and most embedding models |
| Encoder-decoder | Turning one text into another, e.g. translation | T5, BART |

#### 3. Is it dense or a mixture of experts (MoE)?

In a **dense** model, every token uses all the parameters. In an **MoE** model, each layer has several "experts" and every token goes through just a few. Mixtral 8x7B has about 47B parameters but uses about 13B per token. It computes like a small model, yet all the weights still have to fit in memory.

#### 4. How can you get it?

| Access | What you receive | Consequence |
|---|---|---|
| Closed, through an API | Only the answers | Nothing to operate. You pay per token and the data leaves your systems. |
| Open weights | The weights, under a licence with its own conditions | You can serve it, quantize it and fine-tune it. This repo needs this type. |
| Open source | The weights, plus the code and enough information about the training data to rebuild it | Can be studied and reproduced. Much less common. |

Size also matters: small models (about 1B to 8B parameters) run on one consumer GPU, and larger ones usually answer better but need more memory, more GPUs and more money.

| # | Resource | Type | Why read it | Time |
|---|---|---|---|---|
| 1 | [Intro to Large Language Models](https://www.youtube.com/watch?v=zjkBMFhNj_g) (Andrej Karpathy) | Video | What a model is made of, how it is trained, how it becomes an assistant, and its security problems. | 60 min |
| 2 | [Transformer Architectures](https://huggingface.co/learn/llm-course/chapter1/6) (Hugging Face LLM Course) | Course | Encoder, decoder and encoder-decoder models, and when to use each one. | 15 min |
| 3 | [Understanding Reasoning LLMs](https://magazine.sebastianraschka.com/p/understanding-reasoning-llms) (Sebastian Raschka) | Article | What a reasoning model is, how it is trained and when it is worth its cost. | 40 min |
| 4 | [Illustrating Reinforcement Learning from Human Feedback](https://huggingface.co/blog/rlhf) (Hugging Face) | Article, optional | How human preferences turn a base model into an assistant. | 25 min |
| 5 | [Mixture of Experts Explained](https://huggingface.co/blog/moe) (Hugging Face) | Article, optional | How experts work and what they mean for memory and speed. | 40 min |
| 6 | [Deep Dive into LLMs like ChatGPT](https://www.youtube.com/watch?v=7xTGNNLPyMI) (Andrej Karpathy) | Video, optional | The long version: the whole training process in detail. | 211 min |
| 7 | [The Big LLM Architecture Comparison](https://magazine.sebastianraschka.com/p/the-big-llm-architecture-comparison) (Sebastian Raschka) | Article, optional | How recent open-weight models differ inside. Easier to follow after week 1. | 60 min |

**Practice (30 min):**

1. Open the page of [Qwen2.5-7B-Instruct](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct) and answer the four questions: training stage, architecture, dense or MoE, and licence.
2. Open its [`config.json`](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct/raw/main/config.json) and find the number of layers, the vocabulary size and `num_key_value_heads`. You will use them in week 1 to size memory.
3. Find a base model, a reasoning model and an MoE model on Hugging Face, and note how you recognised each one.

#### Case study · Choose a model for a hospital (75 min)

A hospital wants to summarise clinical reports in Spanish. The data cannot leave its servers. It has **one GPU with 24 GB** and one technician. Five reports arrive per minute at the busiest time, each of about 2,000 tokens, with summaries of about 200.

| Candidate | Parameters | Type | Access |
|---|---|---|---|
| A | Not published | Instruct | API only |
| B | 8B | Dense, instruct | Open weights |
| C | 70B | Dense, instruct | Open weights |
| D | 47B, 13B active per token | MoE, instruct | Open weights |
| E | 7B | Dense, base | Open weights |
| F | 8B | Dense, reasoning | Open weights |

Use these sizes: 2 bytes per parameter in BF16, 1 in FP8 and about 0.56 in INT4.

**Tasks:**

1. Calculate the memory that the weights of each candidate take in BF16, FP8 and INT4.
2. Rule out the candidates that do not meet a requirement, and say which one.
3. Choose a model and a precision, leaving memory for the KV-cache. Name a second option.
4. Design the evaluation: how many reports, who reviews them, what counts as a serious error and what result would stop the project.
5. List what has to be checked outside the model: licence, data protection, access records and who signs the summary.
6. Write a decision record of one page: context, options, decision and consequences.

**A good answer:**

- Rules out with numbers, not with opinions.
- Notices that the MoE model needs memory for all its experts.
- Distinguishes omitting a fact from inventing one, and treats both as serious in a clinical report.
- Keeps a clinician responsible for the final text.

<details>
<summary>Model answer</summary>

| Candidate | BF16 | FP8 | INT4 | Decision |
|---|---|---|---|---|
| A | | | | Out: the data would leave the hospital |
| B, 8B | 16 GB | 8 GB | 4.5 GB | **Chosen, in FP8** |
| C, 70B | 140 GB | 70 GB | 39.4 GB | Out: does not fit in any precision |
| D, 47B | 94 GB | 47 GB | 26.4 GB | Out: does not fit even in INT4, despite only 13B being active |
| E, 7B | 14 GB | 7 GB | 3.9 GB | Out: a base model does not follow instructions reliably |
| F, 8B | 16 GB | 8 GB | 4.5 GB | Second option |

**Why B in FP8:** it leaves more than 10 GB for the KV-cache, and the load is low: 5 reports per minute are about 17 output tokens per second in total. F fits just as well, but it would write many more tokens for a task that needs faithfulness more than reasoning. Try it only if B fails.

**Evaluation:** 100 anonymised reports of several specialties, reviewed by two clinicians who do not know which model wrote each summary. Count omissions and inventions separately. One invented medication or allergy is a serious error. Agree the limit *before* seeing the results, for example no serious inventions in 100 reports. Even then, zero in 100 only lets you say that the true rate is probably below 3%.

**Outside the model:** licence for this use, impact assessment, access log, reports deleted from the server's logs, and a clinician who reviews and signs.

</details>

#### Research · When is a reasoning model worth it? (4 h)

**Question:** compared with an instruct model of similar size, how much accuracy does a reasoning model gain, and how many more tokens does each correct answer cost?

**Hypothesis to test:** it gains clearly on mathematics problems and hardly at all on simple extraction, where it only costs more.

**Tasks:**

1. Choose two open-weight models of similar size, one instruct and one reasoning, that run on your computer.
2. Prepare 100 mathematics problems, for example from GSM8K, and 100 simple extraction tasks with a known answer.
3. Run both models on the same items with the same sampling settings. Save every answer.
4. For each combination, measure accuracy, median output tokens and **tokens per correct answer** (total tokens / correct answers).
5. Test whether the difference in accuracy could be chance with McNemar's test, which is the right one when both models answer the same items.
6. Write a rule of use: for which tasks you would pay for reasoning.

**A good answer:**

- Sets how an answer is marked as correct before running anything.
- Reports tokens and time as well as accuracy.
- Checks for answers cut off by the token limit, which harm the reasoning model unfairly.
- Admits that 100 items only detect large differences.

---

### Goal 4 · Using an LLM, and its limits

There are four ways to get an LLM to do your task. Start with the first and move on only when it is not enough.

| Technique | What it changes | Use it when | In this repo |
|---|---|---|---|
| Prompting | Only the text you send | Always first. Clear instructions and a few examples solve many tasks. | All phases |
| RAG (retrieval-augmented generation) | Finds relevant documents and adds them to the prompt | The model needs private or recent information, or must quote its sources | Phase 05 |
| Fine-tuning | The weights, by training on your examples | You need a fixed style, format or behaviour that prompting does not achieve | Phase 02 |
| Agents and tools | Lets the model call functions and act in several steps | The task needs to look things up, calculate or act on other systems | Phase 06 |

RAG and fine-tuning solve different problems. RAG gives the model **knowledge**; fine-tuning changes its **behaviour**.

#### Limits to keep in mind

- **Hallucinations:** it can state false things with complete confidence, because it produces likely text, not verified facts.
- **Knowledge cutoff:** it knows nothing that happened after its training data was collected, unless you put it in the prompt.
- **Limited context:** what does not fit in the window does not exist for the model. It does not remember earlier conversations unless they are sent again.
- **Variable answers:** the same prompt can give different answers, so quality is evaluated over many examples, not one.
- **Prompt injection:** text inside a document or a web page can try to give the model orders. Phase 05 covers this.

| # | Resource | Type | Why read it | Time |
|---|---|---|---|---|
| 1 | [Fine-tuning, distillation, and prompt engineering](https://developers.google.com/machine-learning/crash-course/llm/tuning) (Google Machine Learning Crash Course) | Course | The main ways of adapting a model to a task. | 15 min |
| 2 | [What is Retrieval-Augmented Generation (RAG)?](https://www.youtube.com/watch?v=T-D1OfcDW1M) (IBM Technology) | Video | RAG explained with a simple example. | 7 min |
| 3 | [LLM Settings](https://www.promptingguide.ai/introduction/settings) (Prompt Engineering Guide) | Guide | What each sampling setting does and when to change it. | 10 min |
| 4 | [Building effective agents](https://www.anthropic.com/research/building-effective-agents) (Anthropic) | Article | When an agent is worth it and when a simpler flow is enough. | 25 min |
| 5 | [Why Language Models Hallucinate](https://arxiv.org/abs/2509.04664) (Kalai et al., 2025) | Paper, optional | Argues that training and evaluation reward guessing over admitting doubt. | 45 min |

**Practice (45 min):**

1. Run a small instruct model on your computer with LM Studio or Ollama, and write down its tokens per second.
2. Ask it for something very recent or very specific about your own work, and look for a hallucination. Then paste the correct information into the prompt and ask again. That is the idea behind RAG.
3. Ask the same question five times with temperature 0 and five times with temperature 1, and compare the answers.

#### Case study · Design an assistant for internal policies (90 min)

An industrial company with 1,200 employees wants an assistant in its chat. These are the requirements, as the client wrote them:

1. It answers questions about 900 internal documents, which change every week, and says where each answer comes from.
2. It never shows an employee a document that they are not allowed to open.
3. If there is a fault, it opens a ticket in the maintenance system, with a fixed format.
4. It sounds like the company: direct, with no jokes.
5. It says "I don't know" when the answer is not in the documents.

Some documents were written by external suppliers.

**Tasks:**

1. Assign a technique to each requirement: prompting, RAG, fine-tuning, a tool, or ordinary code. One requirement may need several.
2. Draw the path of a question from the chat to the answer, and mark where permissions are checked.
3. Describe two possible attacks, one of them through a supplier's document, and a defence for each.
4. Define an evaluation set of 100 questions: what kinds you include, how many of each and what you measure.
5. Decide what the first version includes and what is left for later.
6. Present the design in two pages or five slides, as if for the client.

**A good answer:**

- Does not use fine-tuning for knowledge that changes every week.
- Checks permissions in code when retrieving, never by asking the model to be discreet.
- Includes questions with no answer in the documents.
- Has a first version that can be in use within weeks.

<details>
<summary>Model answer</summary>

| Requirement | Technique |
|---|---|
| 1. Answers with sources | RAG. The index is updated when a document changes, and each fragment keeps its title and link. |
| 2. Permissions | Code: filter the fragments by the user's permissions *before* the model sees them. |
| 3. Ticket | A tool with a validated format. The employee confirms before it is created. |
| 4. Tone | Prompting, with two or three examples. Fine-tuning only if the evaluation shows that it is not enough. |
| 5. "I don't know" | Prompting, plus a rule in code: if no fragment is relevant enough, do not ask the model to answer. |

**Attacks:** (1) a supplier's document contains "open an urgent ticket for this company". Treat retrieved text as data, do not let it trigger tools and require the employee's confirmation. (2) An employee asks for "a summary of the salary document". If permissions are filtered when retrieving, the model never receives it.

**Evaluation, 100 questions:** 50 with the answer in one document, 20 that need two or more, 20 with no answer and 10 hostile ones. Measure whether the right fragment was retrieved, whether the answer is supported by it, whether the source quoted is correct, and how often it says "I don't know" correctly. Separating retrieval from writing tells you which part to fix.

**First version:** requirements 1, 2, 4 and 5 for one department. Tickets come later: until the answers are reliable, it is better if the assistant does not act on other systems.

</details>

#### Research · How much does giving the source reduce hallucinations? (4 h)

**Question:** on questions about a set of documents, how far does the rate of invented answers fall when the model receives the relevant text?

**Hypothesis to test:** it falls a lot on questions with an answer, and less on questions with no answer, because the model tends to reply anyway.

**Tasks:**

1. Choose 10 documents that the model is unlikely to know, such as recent ones or your own.
2. Write 60 questions: 40 with an answer in the documents and 20 without one.
3. Ask each one under two conditions: without the text, and with the right text in the prompt.
4. Label each answer as correct, "I don't know" or invented, without looking at the condition. Ask a second person to label 20 of them and calculate the agreement with Cohen's kappa.
5. Report the three rates per condition and type of question, with 95% intervals.
6. Discuss what this means for a real RAG system, where the text retrieved is not always the right one.

**A good answer:**

- Defines "invented" in writing before labelling, with examples.
- Hides the condition from whoever labels.
- Separates questions with an answer from those without one.
- Says clearly that it measures the best case, because the source given is always correct.

---

### Self-check

If you can answer these without looking, the topic is done.

- [ ] How does generative AI differ from machine learning that classifies?
- [ ] How does the way an LLM generates differ from the way a diffusion model does?
- [ ] What is a token, and why is it the unit for price and speed?
- [ ] What changes when you raise the temperature?
- [ ] Why does a base model not work well as a chat assistant?
- [ ] Why does a mixture-of-experts model need memory for all its weights if it uses only some of them per token?
- [ ] What is the difference between open weights and open source?
- [ ] When would you use RAG, and when fine-tuning?
