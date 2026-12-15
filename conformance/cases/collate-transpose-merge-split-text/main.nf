// conformance: unordered
workflow {
    channel.of(1, 2, 3, 4, 5).collate(2).view { x -> "c2 ${x}" }
    channel.of(1, 2, 3, 4, 5).collate(2, false).view { x -> "c2f ${x}" }
    channel.of(1, 2, 3, 4, 5).collate(3, 1).view { x -> "c31 ${x}" }
    channel.of(1, 2, 3, 4, 5).collate(3, 1, false).view { x -> "c31f ${x}" }
    channel.of(1, 2).collate(3, 1).view { x -> "c31short ${x}" }
    channel.of(1, 2, 3).collate(5).view { x -> "c5 ${x}" }

    channel.of([1, ['a', 'b']], [2, ['c']]).transpose().view { x -> "t ${x}" }
    channel.of(['k', [1, 2], [7, 8]]).transpose().view { x -> "t3 ${x}" }
    channel.of(['k', [1, 2], 5]).transpose().view { x -> "t5 ${x}" }
    channel.of(['k', [1, 2], [7, 8, 9]]).transpose(by: 1).view { x -> "t4 ${x}" }

    channel.of(1, 2, 3).merge(channel.of('a', 'b', 'c')).view { x -> "m ${x}" }
    channel.of(1, 2, 3).merge(channel.of('a', 'b')).view { x -> "m2 ${x}" }
    channel.of([1, 2], [3, 4]).merge(channel.of('a', 'b')).view { x -> "m3 ${x}" }

    channel.fromPath('data/a.txt').splitText().map { x -> x.replace('\n', 'N') }.view { x -> "s [${x}]" }
    channel.fromPath('data/b.txt').splitText().map { x -> x.replace('\n', 'N') }.view { x -> "b [${x}]" }
    channel.fromPath('data/c.txt').splitText().map { x -> x.replace('\n', 'N').replace('\r', 'R') }.view { x -> "c [${x}]" }
    channel.fromPath('data/e.txt').splitText().view { x -> "e [${x}]" }
    channel.fromPath('data/a.txt').splitText(by: 3).map { x -> x.replace('\n', 'N') }.view { x -> "by3 [${x}]" }
    channel.fromPath('data/a.txt').splitText(limit: 1).map { x -> x.replace('\n', 'N') }.view { x -> "lim [${x}]" }
    channel.fromPath('data/a.txt').splitText { l -> l.trim() }.view { x -> "cl [${x}]" }
}
