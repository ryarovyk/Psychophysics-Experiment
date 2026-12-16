function shuffled(items, random = Math.random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function sample(items, count, random = Math.random) {
  if (count > items.length) {
    throw new Error("Not enough stimuli to sample");
  }
  return shuffled(items, random).slice(0, count);
}

function makePlan(pool, random = Math.random) {
  const syllableCounts = {
    1: Math.floor(random() * 2),
    3: Math.floor(random() * 2)
  };
  syllableCounts[2] = 15 - syllableCounts[1] - syllableCounts[3];

  const pairs = [];
  for (const [syllableString, count] of Object.entries(syllableCounts)) {
    const syllables = Number(syllableString);
    const male = sample(pool.filter(item => item.gender === "male" && item.syllables === syllables), count, random)
      .sort((a, b) => a.name.length - b.name.length);
    const female = sample(pool.filter(item => item.gender === "female" && item.syllables === syllables), count, random)
      .sort((a, b) => a.name.length - b.name.length);
    for (let i = 0; i < count; i++) {
      pairs.push({id: pairs.length + 1, male: male[i], female: female[i]});
    }
  }

  const edgePairs = sample(pairs, 2, random);
  const excludedMiddlePairs = sample(pairs.filter(pair => !edgePairs.includes(pair)), 3, random);
  const excludedPairIds = new Set([...edgePairs, ...excludedMiddlePairs].map(pair => pair.id));
  const study = Array(30).fill(null);

  for (const [positions, pair] of [ [[0, 1], edgePairs[0]], [[28, 29], edgePairs[1]] ]) {
    const genders = shuffled(["male", "female"], random);
    positions.forEach((position, index) => {
      study[position] = {...pair[genders[index]], pairId: pair.id, studyPosition: position + 1};
    });
  }

  const middle = shuffled(pairs.filter(pair => !edgePairs.includes(pair))
    .flatMap(pair => [
      {...pair.male, pairId: pair.id},
      {...pair.female, pairId: pair.id}
    ]), random);
  middle.forEach((item, index) => {
    study[index + 2] = {...item, studyPosition: index + 3};
  });

  const retained = study.filter(item => !excludedPairIds.has(item.pairId));
  const removed = study.filter(item => excludedPairIds.has(item.pairId));
  const studyNames = new Set(study.map(item => item.name));
  const unstudied = pool.filter(item => !studyNames.has(item.name));
  const recognition = shuffled([
    ...retained.map(item => ({...item, old: true})),
    ...unstudied.map(item => ({...item, old: false}))
  ], random);

  const plan = {study, removed, recognition, pairs};
  validatePlan(plan, pool);
  return plan;
}

function validatePlan(plan, pool) {
  const {study, removed, recognition, pairs} = plan;
  const count = (items, predicate) => items.filter(predicate).length;
  const unique = items => new Set(items.map(item => item.name)).size === items.length;
  const check = (condition, message) => {if (!condition) throw new Error(message);};
  check(pool.length === 60 && unique(pool), "Name pool must contain 60 distinct names");
  check(count(pool, x => x.gender === "male") === 30, "Pool needs 30 male names");
  check(count(pool, x => x.gender === "female") === 30, "Pool needs 30 female names");
  check(study.length === 30 && unique(study), "Study list invalid");
  check(count(study, x => x.gender === "male") === 15, "Study male count invalid");
  check(count(study, x => x.gender === "female") === 15, "Study female count invalid");
  check(removed.length === 10 && unique(removed), "Removal count invalid");
  check(count(removed, x => x.gender === "male") === 5, "Male removal count invalid");
  check(count(removed, x => x.gender === "female") === 5, "Female removal count invalid");
  check(recognition.length === 50 && unique(recognition), "Recognition count invalid");
  check(count(recognition, x => x.old) === 20, "Old items invalid");
  check(count(recognition, x => !x.old) === 30, "New items invalid");
  check(count(recognition, x => x.old && x.gender === "male") === 10, "Old male count invalid");
  check(count(recognition, x => x.old && x.gender === "female") === 10, "Old female count invalid");
  check(count(recognition, x => !x.old && x.gender === "male") === 15, "New male count invalid");
  check(count(recognition, x => !x.old && x.gender === "female") === 15, "New female count invalid");
  check([0, 1, 28, 29].every(index => removed.includes(study[index])), "Edges must be removed");
  check(study[0].pairId === study[1].pairId, "First two must be a matched pair");
  check(study[28].pairId === study[29].pairId, "Last two must be a matched pair");
  check(study[0].pairId !== study[28].pairId, "Both edges must use different pairs");
  check(count(removed, x => x.studyPosition > 2 && x.studyPosition < 29) === 6, "Middle removals invalid");
  check(new Set(removed.map(x => x.pairId)).size === 5, "Exclusions must be full matched pairs");
  check(pairs.length === 15, "Study requires 15 opposite-gender pairs");
  for (const pair of pairs) {
    check(pair.male.syllables === pair.female.syllables, "Pair syllable mismatch");
    check(count(study, x => x.pairId === pair.id) === 2, "Incomplete study pair");
    check([0, 2].includes(count(removed, x => x.pairId === pair.id)), "Partial pair removed");
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {shuffled, sample, makePlan, validatePlan};
}
