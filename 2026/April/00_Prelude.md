# CodingGrit

>Date: 26.04.2026

I've been thinking long and hard about this - _"we live in an era of outsourced reasoning"_ as said by Advait Sarkar in a [TED talk](https://www.ted.com/talks/advait_sarkar_how_to_stop_ai_from_killing_your_critical_thinking) last December. Personally, I would say that it's not just an era of outsourced reasoning, it is also an era of "outsourced craftsmanship" - because AI can produce code at such a scale and speed, that it is almost impossible for humans to match it. Agentic coding is the latest symptom of this problem. It will ruin my coding muscle over time. 
That said, I cannot ignore the value it brings to the enterprise in terms of productivity. At my work, I'm expected to code with AI assistant and get things done faster. Fair ask, I would say for there's a lot at stake at work. 

So, what if I use it? I could easily describe a project, hit a button and watch AI build everything for me - a FastAPI backend? you got it! design a neural net model using PyTorch? sure thing! I can sit back and watch it build from ground up. But at the end of it, I have go through the entire code (of course, I can ask the AI to explain it to me too) to understand what just happened. Personally, this doesn't sit well with me - in fact, I end up lacking a sense of personal accomplishment.

**The Idea**
Pulling myself back from the inner debate, I wondered what can I do about it? I've been contemplating the idea of using the coding assistant as a personal mentor who can help me code better without intervening in the process. The AI should just guide me while responding to my questions, provide descriptive explainers and provide code snippets only as a last resort.

So, I started conversing with Gemini (yes! irony died a thousand deaths with this!) and came up with the idea of this project that I proudly call CodeGrit! (No, the name is not AI-inspired! Trust me.)

Now, to the core elements of this idea:

**1. The Brain**
I configured [NotebookLM](https://notebooklm.google.com) with all AI/ML concepts or technologies that I wanted to master. It is basically a repository of skills.

**2. The Scout**
Then I added agent skills in [Antigravity](https://antigravity.google) to take it from there. Basically, it is a workflow that picks up the top of the list skill that I mentioned in my NotebookLM, and scours the web for any Kaggle datasets, and ArXiV papers to help me work on that skill. The scout will form a problem statement with a suitable objective scoping in all that is needed to hone the skills and provide a document with objective.

**3. The Gym**
From here I go step by step, with consistent sessions of 30-60-90 minute sessions, starting from analysis of data, building model(s), serving them as APIs, learning a lot in the process. Most importantly, the code muscle is strengthened in the process! I'm sure the process will keep evolving, but lets see how this journey takes off!

I can talk through the details of how this is setup. But that is for another time.

Why am I doing it? Because I would still like to be in charge of things in the age of copilots.

Why did I name it CodeGrit? Because, this journey is about **_grit_** where I struggle through each problem each day writing every single line of code. 