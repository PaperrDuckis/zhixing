# Content standards

All teaching content lives in `content/` as plain text. `npm run content` compiles and validates it.
Everything is original writing for this project. Never copy textbooks, exam papers or published readers.
Nothing here has been reviewed by a professional Mandarin editor; `reviewed: no` is the default everywhere.

## Voice
- Standard mainland Mandarin, simplified characters, full-width Chinese punctuation (，。？！“”：).
- Sentences a Chinese person would really say. Prefer short, concrete, specific lines over textbook filler.
  Bad: 我有一本书。 Better: 你的书怎么在我包里？
- English is natural American English (apartment, elevator, Mom, soccer, color, practice), not word-for-word glosses.
- Never put pinyin in Chinese lines: the compiler adds it.
- Avoid stereotypes. Culture notes say who, where and when ("many people in Shanghai…"), and mention variation by age/region/relationship.
- Known vocabulary: a unit may use words from its own level and below. Names and at most ~8% of other words may be new.

## Cast (use these exact names in Chinese text)
| Name | Who |
|---|---|
| 林安 | Alex Lin, 20, American business student, from Chicago. Curious, over-literal, stubborn about doing things himself. Uses "he". Has a younger sister, 林美, and parents in Chicago. |
| 陈雨欣 | 21, Shanghai local, studies journalism, language partner. Direct, funny, secretly worried about her career. |
| 王浩 | 21, roommate, from Harbin, sports student. Generous, messy, always hungry. |
| 李老师 | Mandarin professor, 45ish, dry sense of humour, very observant. |
| 张阿姨 | Runs the noodle restaurant 老张面馆 by the campus gate. Nosy, kind; remembers everyone's order. |
| 周经理 | Internship supervisor at 新月家居 (Xinyue Home, a fictional homeware brand). Precise, fair, hard to read. |
| 刘杰 | 27, coworker, from Chengdu. Helpful, overworked. |
| Sophie | 22, French student. In Chinese text always 苏菲. Confident, impulsive. |
| 陈叔叔 | 陈雨欣's father; owns a small tea shop in Hongkou. |
Alex lives in the dorm through HSK 2, then shares a flat with 王浩 near 同济大学 station from h3-02. He interns from h3-16.
Time runs September (h1-01) → Spring Festival (h2-15) → following autumn (h4-24).
Speakers in dialogue: these names, or a role such as 服务员, 医生, 司机, 房东, 广播, 旁白 (narrator).

## Unit file `content/units/<id>.txt`
Fields are separated by `|`. Never use `|` inside text. Blank lines and lines starting `//` are ignored.
```
## goals
Order a meal and ask what's in a dish
## scene
One or two English sentences that set the scene.
## words
迟到|chídào|v|to be late|今天早上我上课迟到了。|I was late for class this morning.|上课迟到, 经常迟到
## story
旁白: 星期六早上，林安起晚了。|Saturday morning: Alex has overslept.
林安: 糟了，几点了？|Oh no, what time is it?
## check
? 林安为什么着急？|Why is Alex in a hurry?
+ 他起晚了|He overslept
- 他生病了|He's ill
- 他没吃早饭|He hasn't had breakfast
= One-line English explanation that points at the evidence in the story.
## natural
你现在在做什么？|你干嘛呢？|What are you up to?|Casual; fine with friends, too blunt for a teacher.
## fix
我昨天没去了学校。|我昨天没去学校。|没 already says it didn't happen, so 了 goes.
## translate
I've already eaten.|我已经吃了。/ 我已经吃过了。
## culture
English title|English text, 60-120 words.
## speak
English prompt|Chinese model answer (2-4 sentences)
## write
English prompt|Chinese model answer
## reading
title: 中文标题|English title|type
中文句子。|English.
## readcheck
(same format as check)
```
### words
`word|pinyin|pos|gloss|sentence|english|collocations`
- `word` is copied exactly from `syllabus/words-N.txt` (including digits like 会1 and brackets).
- `pinyin`: tone marks, dictionary tones (no sandhi: bù, yī), syllables of one word joined, `'` where needed (nǚ'ér). Neutral tone unmarked. Erhua: `nǎr`, `yìdiǎnr` → write `yīdiǎnr`.
- pos: n v adj adv pron num mw prep conj part intj phr aux pref suf
- gloss: short, the sense meant at this level (a word repeated at a higher level is there for a NEW sense: gloss that one).
- the sentence must contain the word (separable verbs may split), be natural, and be different for every word. 8-20 characters at HSK 1-2, 10-30 at HSK 3-4.
- 2-3 collocations, comma separated, plain Chinese.

### Sizes
| | story | reading | check | readcheck | natural | fix | translate |
|---|---|---|---|---|---|---|---|
| HSK 1 | 10-14 lines | 60-150 chars | 4 | 2 | 2 | 3 | 4 |
| HSK 2 | 12-16 lines | 150-300 | 4 | 3 | 3 | 3 | 5 |
| HSK 3 | 14-20 lines | 300-450 | 5 | 3 | 3 | 4 | 5 |
| HSK 4 | 16-24 lines | 450-700 | 5 | 4 | 3 | 4 | 5 |
In `check`/`readcheck` the `+` line is correct; vary its position; wrong options must be plausible and clearly wrong per the text.
Readings are varied documents: diary, chat log, notice, menu, email, listing, review, news-style item, letter, itinerary.

## Lesson dialogues `content/lessons/<unit id>.txt`
Every HSK unit has four lessons. Lesson 2 has the unit story, lesson 4 the reading; lessons 1 and 3 each get a short dialogue here.
```
## a
scene: One English sentence.
王浩: 你有水吗？|Got any water?
? 王浩想要什么？|What does Wang Hao want?
+ 水|Water
- 茶|Tea
- 钱|Money
= He asks 你有水吗.
## c
(same)
```
`a` recycles words from the FIRST half of the unit's `## words` list, `c` from the SECOND half (as many as sound natural, 6 or more) and the unit's grammar.
8-10 lines at HSK 1-2, 10-14 at HSK 3-4. 2-3 questions each, `+` in varying positions. It is a new moment around the unit's story, not a retelling of it.

## Grammar file `content/grammar/level-N.txt`
```
# ba
pattern: Subject + 把 + object + verb + result
explain: Plain-English paragraph(s). Several `explain:` lines allowed.
seg: 我=subject 把=marker 门=object 关=verb 上=result 了=particle
ex: 我把钥匙忘在家里了。|I left my keys at home.        (5 or more)
wrong: 我把饭吃。|我把饭吃完了。|The verb can't stand alone: say what happened to the food.   (2 or more)
compare: How it differs from its nearest neighbour.
drill: Close the window, please.|请把窗户关上。/ 把窗户关上吧。       (3 or more; accept real alternatives, separated by /)
cloze: 请___书打开。|把|被,给,让|Handling an object you both know about.  (3 or more; exactly one correct)
order: 我 / 把 / 作业 / 做完 / 了|I finished the homework.       (2 or more; only one natural order)
related: bei, result-2
syllabus: 3-61 3-62
```
`syllabus:` lists official grammar items this entry covers, as level-index from `syllabus/grammar-N.json` (1-based index in the array).
seg roles: subject time place verb object marker adverb modal measure number adjective complement particle question connector topic

## Scenario file `content/scenarios/*.txt`
```
# s-noodles
title: 点一碗面|Order a bowl of noodles
place: restaurant        cat: daily|living|university|social|professional
level: 1
npc: 张阿姨
background: English, 1-2 sentences.
goal: English, one checkable goal.
words: 碗|bowl, 辣|spicy
hint: English tip.
@start 张阿姨: 你好！今天吃什么？|Hi! What'll it be today?
> 我想要一碗牛肉面。|You'd like a bowl of beef noodles.|2|size|Clear and natural.
> 你有什么好吃的？|Ask what's good.|2|recommend|A friendly way to start.
> 给我面。|Demand noodles.|0|rude|Grammatical but curt; add 我想要.
@size 张阿姨: 大碗还是小碗？|Large or small?
...
@end-good! 张阿姨: 好嘞，马上来！|Coming right up!|English outcome summary
```
A node is `@name speaker: zh|en`; `>` lines are the learner's choices: `zh|English intention|score 0-2|next node|feedback`.
Nodes ending `!` are endings and carry a third field: the outcome. 5-9 turns, 2-3 choices per node, at least 2 endings.
`place` is one of: airport campus dorm apartment metro store supermarket restaurant cafe mall hospital pharmacy bank office station bund lane

## Fixing a wrong reading
The compiler adds pinyin automatically. If a polyphone comes out wrong in one place, add a line to `content/readings/<your-file>.txt`:
`fragment of the sentence|character or word|correct pinyin`, e.g. `我还得还他书|还|huán` (first occurrence inside the fragment, so choose the fragment to start near it: `还他书|还|huán`).
Inspect the result with `node tools/show.mjs h3-05` (prints every sentence with its pinyin).

## Extra example sentences `content/examples/L<level>-<part>.txt`
One per line: `word|sentence|English`. `word` exactly as in `syllabus/words-N.txt`. Two per word, on top of the one in its unit: one everyday-life sentence and one showing a different collocation, pattern or setting (study, travel, work). Same rules as unit example sentences. Every sentence in the whole project must be unique.

## Library pieces
`content/library/<kind>-<level>-<slug>.txt`, same section format as a unit. Kinds: `story` (extended stories), `realia` (everyday texts you read), `audio` (things you only hear), `business`, `culture`.
Sections: `goals`, `scene` (one or two English sentences that put Alex or the learner in the situation), `words` (key terms, 7 fields as in units), `reading` (first line `title: 中文|English|type`, then `中文|English` per line), `readcheck` (3-4 questions).
In `audio` pieces each reading line may start with a speaker, `陈雨欣: 你到哪儿了？|Where are you?`; the English side carries no speaker. `广播` is the announcer/recorded-system voice. No bracketed stage directions: every character on the line is spoken.
