# Review: short library pieces, level 4 (realia-4, audio-4)

Reviewed: 33 pieces (18 `realia-4`, 15 `audio-4`; the older `realia-4-job-ad` was not part of the batch). 31 changed, 2 left as they were (dont-tell-your-dad, rescue-calls).
`--check realia-4` and `--check audio-4`: 0 errors, 0 warnings. No full build was run, so `public/content` and any recorded audio still have the old text. The reviewer is a language model, not a native speaker; `reviewed: no` should stay.

## Changes
**Too close to another level**
- fat-cat-notice (vs. realia-1-shop-cat): the "pretends he hasn't eaten" joke and the milk are gone. It is now an investigation: six meals a day counted from the video, a weight log, and a last entry in which the shop apologizes because the owner's own husband was the midnight feeder. Last question rewritten.
- black-suitcase (vs. audio-3-wrong-suitcase): no swapped suitcase any more. An unclaimed suitcase circles carousel 6 with an alarm clock singing inside it while its owner waits at carousel 3. Three of four questions rewritten; ends on a useful reminder.

**Joke endings varied**
- landlord-chat ends with the rent deduction and the mother's hot shower; last question is now about the 300-yuan limit.
- dry-the-quilts ends with advice on drying clothes indoors (new last question). recipe-comments ends with a practical note from the author.

**Logic, facts, consistency**
- island-boat: on Wednesdays the 8:15 and 9:45 return boats are canceled too (the boat never went out).
- elevator-notes: the washing machine moved from 302 to 402, directly under 502, so nobody asks why 402 heard nothing; 702's note reordered.
- ok-mom: the 'why' note said the free afternoon was "exactly when" the 12:30 interview was. letter-to-song: several songs, not one, so four people have time to turn up.
- return-form: third cat joke in the batch replaced (the neighbor's mother is on the sofa).

**Unnatural Chinese, or not like the real thing**
- guesthouse: 接客人不收费 → 车站接送免费 (接客 can mean prostitution). sick-leave: 不让她看 → 不给她看, closer to WeChat's 不给谁看; new title.
- flight-messages: airline text in the usual 由…改为… form; 好好呼吸 → 坐好休息一会儿. bank menu: 欢迎致电, 给您回电话.
- plant-card: 浇水太多死的 → 水浇得太多才死的. honest-menu: 有一点儿辣 is now on the menu line itself. return-form: 退款, 改大了.
- Small word fixes in essay-email, landlord-chat, receipt, roommate-ad, diary, postcard, forty-kilos, ok-mom, two-trains.

**English**
- "Haitian Airlines" (reads as Haiti) → Sea & Sky Airlines; Lantian → Blue Sky; "ill" → "sick"; excuse three in essay-email; 王浩 left in characters in an English line.

**Glosses added** for words outside the HSK 1-4 lists: 致电 转账 盖子 勺 红烧肉 酸菜 反而 轮到 单程 可怜 退款 照常 好转 平分 照样 不像话 欠 恢复 餐车 去世 秘密 骗 补充 火腿肠.

**Readings** (`content/readings/short-4.txt`): 没还 huán, 待两天 dāi, 睡觉 shuìjiào, 干得快 gān, 转了二十分钟 zhuàn, 银行卡 yínháng, 当天 dàngtiān, 谁 shéi; 蓝天 was "LánTiān"; 飞飞, 小米, 馒头 (cat) and 经理 (cat) capitalized.

## Speakers voiced with the wrong sex
- **爷爷** in audio-4-zoo-trip: `tools/tts.py` matches 大爷 but not 爷爷, so he gets a female voice. Add 爷爷 to the male list.
- No 老板, 医生 or 骑手 speaks in audio-4. 快递小哥, 师傅, 司机, 唐哥, 范先生, 男生 and 爸爸 are matched as male. 导游, 经理, 主持人 and 阿宁 are female by default, which fits the text.
- In old-phone the 广播 voice should be the man's wife. The default female announcer works but sounds official.

## Open questions for a native speaker
- 当天 in 当天有效 / 当天收拾: dàngtiān here; other units (h3-03, h4-05) use the compiler's default dāngtiān. Pick one.
- fat-cat-notice: does 我爱人 in a handwritten shop notice sound right, or would 我老公 be more natural?
- black-suitcase and traffic-radio: is the announcers' chatty tone believable, or too playful?
- honest-guide: 大家往我这边靠一靠 and 日子是公司定的. Would a guide say these?
- old-phone: 她前年不在了 or 她前年走了?

## Unverified claims
- two-trains-in-one: that Shanghai-Qingdao/Yantai trains run coupled, split at Jinan and stop six minutes at Nanjing South. Coupled 8-car sets with no way through between cars 8 and 9 are real; this route and these times were not checked.
- plant-card: watering intervals, and snake plant being mildly toxic to cats and dogs (general knowledge, not looked up). Same for scallion and cats in fat-cat-notice.
- honest-menu: peanuts in mapo tofu and in fish with pickled greens are this cook's recipe, not the standard one.
- dry-the-quilts: that air conditioning dries clothes overnight.
- slow-checkout-news is fictional (白塔市), though "slow" checkouts exist in other countries.
