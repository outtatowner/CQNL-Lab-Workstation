import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearExternalBaseDefinitionCache,
  computeNilResolutionCongruence,
  extractPromptBaseTerms,
  fetchExternalBaseDefinitions,
} from './externalBaseDefinitions';
import {
  classifyHwaArchetype,
  createInitialHwaForgeState,
} from './fb0HwaForge';
import {
  advanceAmalgamPipelineStepAsync,
  createAmalgamPipelineSession,
  runDiplomatStep,
  runHwaAmalgamPipeline,
  runHwaAmalgamPipelineAsync,
  runResearcherStep,
  runResearcherStepAsync,
  serializeResearcherArtifact,
} from './hwaAmalgamPipeline';
import {
  processFb0ConsoleInput,
  processFb0ConsoleInputAsync,
  willRunAsyncConsoleResearch,
} from './minGgufSet';

test('extractPromptBaseTerms prioritizes facet/subject terms and strips stop words', () => {
  const terms = extractPromptBaseTerms(
    'Please build me a simple graphing calculator with a 6NF grid',
    'graphing calculator',
    ['plot_function', 'store_relation'],
    ['crisp'],
    ['graph_calc', 'gridcraft_6nf'],
    4
  );
  assert.ok(terms.length >= 2 && terms.length <= 4);
  assert.equal(terms[0].term, 'Graphing calculator');
  assert.equal(terms[1].term, 'Sixth normal form');
  assert.ok(!terms.some((t) => t.term.toLowerCase() === 'please' || t.term.toLowerCase() === 'build'));
});

test('fetchExternalBaseDefinitions uses Wikipedia OpenSearch + REST Summary and caches results', async () => {
  clearExternalBaseDefinitionCache();
  let calls = 0;
  const mockFetch: typeof fetch = async (input) => {
    calls++;
    const url = String(input);
    if (url.includes('action=opensearch')) {
      return new Response(
        JSON.stringify([
          'Tic-tac-toe',
          ['Tic-tac-toe'],
          ['Paper-and-pencil game for two players'],
          ['https://en.wikipedia.org/wiki/Tic-tac-toe'],
        ]),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (url.includes('/page/summary/')) {
      return new Response(
        JSON.stringify({
          title: 'Tic-tac-toe',
          extract: 'Tic-tac-toe is a paper-and-pencil game for two players who take turns marking spaces in a three-by-three grid with X or O.',
          content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Tic-tac-toe' } },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    return new Response('not found', { status: 404 });
  };

  const first = await fetchExternalBaseDefinitions([{ term: 'Tic-tac-toe', role: 'facet' }], {
    fetchImpl: mockFetch,
  });
  assert.equal(first.length, 1);
  assert.equal(first[0].source, 'wikipedia_rest');
  assert.equal(first[0].sourceUrl, 'https://en.wikipedia.org/wiki/Tic-tac-toe');
  assert.equal(first[0].nilAtom, "(: () 'tic-tac-toe)");
  assert.ok(first[0].definition.includes('three-by-three grid'));

  const callsAfterFirst = calls;
  const second = await fetchExternalBaseDefinitions([{ term: 'Tic-tac-toe', role: 'facet' }], {
    fetchImpl: mockFetch,
  });
  assert.equal(calls, callsAfterFirst, 'second lookup should hit cache');
  assert.equal(second[0].digest64, first[0].digest64);
});

test('fetchExternalBaseDefinitions falls back honestly without fabricated URLs when offline', async () => {
  clearExternalBaseDefinitionCache();
  const failingFetch: typeof fetch = async () => {
    throw new Error('Network unreachable');
  };

  const defs = await fetchExternalBaseDefinitions([{ term: 'Graphing calculator', role: 'facet' }], {
    fetchImpl: failingFetch,
  });
  assert.equal(defs.length, 1);
  assert.equal(defs[0].source, 'canonical_fallback');
  assert.equal(defs[0].sourceUrl, undefined);
  assert.ok(defs[0].definition.toLowerCase().includes('plotting'));
});

test('fetchExternalBaseDefinitions drops non-https source URLs', async () => {
  clearExternalBaseDefinitionCache();
  const httpFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('action=opensearch')) {
      return new Response(
        JSON.stringify(['Paint', ['Paint'], ['Raster editor'], ['http://insecure.example/paint']]),
        { status: 200 }
      );
    }
    return new Response(
      JSON.stringify({
        title: 'Paint',
        extract: 'Paint is a raster graphics editor that allows drawing shapes and applying colors on a canvas.',
        content_urls: { desktop: { page: 'http://insecure.example/paint' } },
      }),
      { status: 200 }
    );
  };

  const defs = await fetchExternalBaseDefinitions([{ term: 'Paint', role: 'facet' }], {
    fetchImpl: httpFetch,
  });
  assert.equal(defs[0].source, 'wikipedia_rest');
  assert.equal(defs[0].sourceUrl, undefined);
});

test('computeNilResolutionCongruence rewards prompt coverage and () closure', () => {
  const prompt = 'build a tic-tac-toe game';
  const defs = [
    {
      term: 'Tic-tac-toe',
      normalizedTerm: 'tic-tac-toe',
      nilAtom: "(: () 'tic-tac-toe)",
      definition: 'A two-player game played on a 3x3 grid with X and O marks.',
      source: 'canonical_fallback' as const,
      fetchedAtMs: 0,
      role: 'facet' as const,
      digest64: '0x0000000000000001',
    },
  ];
  const closed = computeNilResolutionCongruence(prompt, defs, '(. (. ASM (. LISP tic_tac_toe)) ())', true);
  assert.equal(closed.congruentWholeVerified, true);
  assert.ok(closed.congruenceScore01 >= 0.7);
  assert.ok(closed.coveredPromptTerms.includes('tic-tac-toe'));

  const open = computeNilResolutionCongruence(prompt, [], '()', false);
  assert.equal(open.congruentWholeVerified, false);
  assert.equal(open.congruenceScore01, 0);
});

test('sync and async amalgam pipelines produce formal HWA spec and congruent () closure', async () => {
  clearExternalBaseDefinitionCache();
  const forge = createInitialHwaForgeState();
  const spec = 'build a fun tic-tac-toe game';

  const dip = runDiplomatStep(spec);
  const syncRes = runResearcherStep(dip);
  assert.equal(syncRes.formalSpec.specVersion, '1.0');
  assert.ok(syncRes.formalSpec.formalDefinitionSexp.includes('(defhwa-spec'));
  assert.ok(syncRes.formalSpec.baseNilDefinitions.length >= 1);
  assert.equal(syncRes.formalSpec.externalSourceCount, 0);
  assert.equal(syncRes.formalSpec.congruentWholeVerified, true);

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('action=opensearch')) {
      return new Response(JSON.stringify([spec, ['Tic-tac-toe'], ['Two-player grid game'], ['https://en.wikipedia.org/wiki/Tic-tac-toe']]), { status: 200 });
    }
    return new Response(
      JSON.stringify({
        title: 'Tic-tac-toe',
        extract: 'Tic-tac-toe is a fun two-player turn-based game on a 3x3 grid using X and O symbols.',
        content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Tic-tac-toe' } },
      }),
      { status: 200 }
    );
  };

  const asyncRes = await runResearcherStepAsync(dip, { fetchImpl: mockFetch });
  assert.ok(asyncRes.formalSpec.externalSourceCount >= 1);
  assert.notEqual(asyncRes.handoff64, syncRes.handoff64, 'external () definitions must seal into Researcher handoff64');

  const serialized = JSON.parse(serializeResearcherArtifact(dip, asyncRes)) as {
    formalSpec: { externalSourceCount: number; baseNilDefinitions: Array<{ source: string; sourceUrl?: string }> };
  };
  assert.ok(serialized.formalSpec.externalSourceCount >= 1);
  assert.ok(serialized.formalSpec.baseNilDefinitions.some((d) => d.source === 'wikipedia_rest'));

  const syncFull = runHwaAmalgamPipeline(forge, spec);
  assert.equal(syncFull.session.closure?.congruentWholeVerified, true);

  const asyncFull = await runHwaAmalgamPipelineAsync(forge, spec, undefined, undefined, { fetchImpl: mockFetch });
  assert.equal(asyncFull.session.closure?.allPassed, true);
  assert.equal(asyncFull.session.closure?.congruentWholeVerified, true);
  assert.ok((asyncFull.session.closure?.externalDefinitionsCount ?? 0) >= 1);

  // Step-by-step async progression hits external search on Diplomat → Researcher transition
  const s0 = createAmalgamPipelineSession(spec);
  const s1 = await advanceAmalgamPipelineStepAsync(s0, forge, undefined, { fetchImpl: mockFetch });
  assert.equal(s1.session.stage, 'diplomat');
  const s2 = await advanceAmalgamPipelineStepAsync(s1.session, s1.nextForge, undefined, { fetchImpl: mockFetch });
  assert.equal(s2.session.stage, 'researcher');
  assert.ok((s2.session.researcher?.formalSpec.externalSourceCount ?? 0) >= 1);
});

test('processFb0ConsoleInputAsync executes unbroken D→R(external)→P→E→Amalgam chain with zero forks', async () => {
  clearExternalBaseDefinitionCache();
  const forge = createInitialHwaForgeState();
  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('action=opensearch')) {
      return new Response(
        JSON.stringify([
          'Pong',
          ['Pong'],
          ['Classic table tennis video game'],
          ['https://en.wikipedia.org/wiki/Pong'],
        ]),
        { status: 200 }
      );
    }
    return new Response(
      JSON.stringify({
        title: 'Pong',
        extract: 'Pong is a 1972 table tennis sports video game featuring two paddles and a bouncing ball.',
        content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Pong' } },
      }),
      { status: 200 }
    );
  };

  assert.equal(willRunAsyncConsoleResearch('lets make a game of ping pong', 'auto'), true);
  assert.equal(willRunAsyncConsoleResearch('/help', 'auto'), false);

  const built = await processFb0ConsoleInputAsync('lets make a game of ping pong', 'auto', forge, 0, {
    fetchImpl: mockFetch,
  });

  assert.ok(built.pipelineSteps && built.pipelineSteps.length === 3);
  const [dipStep, resStep, profStep] = built.pipelineSteps!;
  assert.equal(built.chainVerified, true);
  assert.equal(resStep.stepHandoffIn, dipStep.stepHandoffOut, 'Diplomat out must equal Researcher in');
  assert.equal(profStep.stepHandoffIn, resStep.stepHandoffOut, 'Researcher (external) out must equal Professor in');
  assert.equal(built.stepHandoffIn, profStep.stepHandoffOut, 'Professor out must equal Engineer in');

  const resJson = JSON.parse(resStep.emittedCode!) as {
    formalSpec: { specSeal64: string; baseDefDigest64: string; externalSourceCount: number };
  };
  const profJson = JSON.parse(profStep.emittedCode!) as {
    formalSpecSeal64: string;
    externalDefinitionsCount: number;
    checks: Array<{ name: string; passed: boolean }>;
  };
  assert.ok(resJson.formalSpec.externalSourceCount >= 1);
  assert.equal(profJson.formalSpecSeal64, resJson.formalSpec.specSeal64, 'Professor must consume exact external Researcher specSeal64');
  assert.equal(profJson.externalDefinitionsCount, resJson.formalSpec.externalSourceCount);
  assert.ok(profJson.checks.some((c) => c.name === 'formal_spec_congruent' && c.passed));
  assert.ok(built.emittedCode?.includes(`FORMAL_SPEC_SEAL_64 = ${resJson.formalSpec.specSeal64}ULL`));
  assert.ok(built.emittedCode?.includes(`BASE_DEF_DIGEST_64  = ${resJson.formalSpec.baseDefDigest64}ULL`));
  assert.equal(built.nextLastSpecContext, 'ping pong');
  assert.notEqual(classifyHwaArchetype('game').archetype, 'platformer', 'bare "game" must not force Mario platformer');

  // Standalone /research followed by bare "generate the game" stays on the researched concept
  const researched = await processFb0ConsoleInputAsync('/research ping pong', 'auto', forge, 0, {
    fetchImpl: mockFetch,
  });
  assert.equal(researched.speaker, 'researcher');
  assert.equal(researched.nextLastSpecContext, 'ping pong');
  assert.deepEqual(researched.nextSpecHistory, ['ping pong']);

  const followUp = await processFb0ConsoleInputAsync('generate the game', 'auto', researched.nextForge, 1, {
    specHistory: researched.nextSpecHistory,
    lastSpecContext: researched.nextLastSpecContext,
    fetchImpl: mockFetch,
  });
  assert.ok(followUp.spawnedHwaSymbol?.includes('PING_PONG'));
  assert.equal(followUp.chainVerified, true);
  assert.ok(!followUp.spawnedHwaSymbol?.includes('MARIO'));

  // Sync path still remains deterministic and unbroken
  const syncRes = processFb0ConsoleInput('/research graphing calculator', 'auto', forge, 0);
  assert.equal(syncRes.speaker, 'researcher');
  assert.equal(syncRes.requestedResearchPrompt, 'graphing calculator');
});
