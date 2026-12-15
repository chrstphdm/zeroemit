// conformance: unordered
workflow {
    channel.fromPath('data/*').view { f -> "default ${f.name}" }
    channel.fromPath('data/*', type: 'any').view { f -> "any ${f.name}" }
    channel.fromPath('data/*', type: 'dir').view { f -> "dir ${f.name}" }
    channel.fromPath('data/*', hidden: true).view { f -> "hidden ${f.name}" }
    channel.fromPath('data/*', type: 'any', hidden: true).view { f -> "anyhidden ${f.name}" }
    channel.fromPath('data/sub/*', type: 'any').view { f -> "sub ${f.name}" }
    channel.fromPath('data/{a,sub}*', type: 'any').view { f -> "braces ${f.name}" }
    channel.fromPath('data/**').view { f -> "star2 ${f.name}" }
    channel.fromPath('data/**', hidden: true).view { f -> "star2hidden ${f.name}" }
    channel.fromPath('data/**.txt').view { f -> "star2txt ${f.name}" }
    channel.fromPath('data/**/*.txt').view { f -> "star2slash ${f.name}" }
    channel.fromPath('data/**', maxDepth: 1).view { f -> "depth1 ${f.name}" }
    channel.fromPath('data/**/*.txt', maxDepth: 1).view { f -> "slashdepth1 ${f.name}" }
    channel.fromPath('data/**.txt', maxDepth: 0).view { f -> "depth0 ${f.name}" }
    channel.fromPath('data/**', maxDepth: -1).view { f -> "negative ${f.name}" }
    channel.fromPath('data/.*').view { f -> "dotglob ${f.name}" }
    channel.fromPath('data/a.txt', checkIfExists: true).view { f -> "exists ${f.name}" }
    channel.fromPath('data/sub', checkIfExists: true).view { f -> "direxists ${f.name}" }
    channel.fromPath('data/*.txt', checkIfExists: true).view { f -> "globexists ${f.name}" }
    channel.fromPath('data/*.csv').view { f -> "nomatch ${f.name}" }
    channel.fromPath(['data/*.txt', 'data/sub/*.txt', 'data/nope.txt']).view { f -> "list ${f.name}" }
}
