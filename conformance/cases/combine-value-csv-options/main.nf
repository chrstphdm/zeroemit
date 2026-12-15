// conformance: unordered
workflow {
    channel.of(1, 2).combine(channel.value('x')).view { v -> "cv ${v}" }
    channel.of(1, 2).combine(['a', 'b']).view { v -> "cl ${v}" }
    channel.of([1, 2]).combine(['a']).view { v -> "cls ${v}" }
    channel.value(1).combine(channel.of('a', 'b')).view { v -> "vc ${v}" }
    channel.value(1).combine(channel.value(2)).view { v -> "vv ${v}" }

    channel.fromPath('data/m.csv').splitCsv(skip: 1).view { v -> "sk ${v}" }
    channel.fromPath('data/m.csv').splitCsv(header: ['t', 'z'], skip: 1).view { v -> "hl ${v}" }
    channel.fromPath('data/m.csv').splitCsv(header: true, limit: 2).view { v -> "lim ${v}" }
    channel.fromPath('data/m.csv').splitCsv(limit: 2).view { v -> "lim2 ${v}" }
    channel.fromPath('data/n.csv').splitCsv(skip: 1, header: true).view { v -> "sh ${v}" }
}
