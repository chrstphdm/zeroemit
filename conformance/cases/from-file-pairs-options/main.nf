// conformance: unordered
workflow {
    channel.fromFilePairs('data/*_{1,2}.fq').view { k, f -> "pair ${k} ${f.collect { p -> p.name }}" }
    channel.fromFilePairs('data/*_{1,2}.fq', flat: true).view { k, a, b -> "flat ${k} ${a.name} ${b.name}" }
    channel.fromFilePairs('data/*_{1,2}.fq', size: 1).view { k, f -> "s1 ${k} ${f.collect { p -> p.name }}" }
    channel.fromFilePairs('data/*_{1,2}.fq', size: 1, flat: true).view { k, a -> "s1flat ${k} ${a.name}" }
    channel.fromFilePairs('data/*_{1,2}.fq', size: 2).view { k, _f -> "s2 ${k}" }
    channel.fromFilePairs('data/*.fq', size: 1).view { k, f -> "all1 ${k} ${f.collect { p -> p.name }}" }

    channel.of([1, 2], [1], [0, 9, 9], [1, 1]).toSortedList().view { x -> "len ${x}" }
    channel.of(['b', 1], ['a', 2], ['a', 1]).toSortedList().view { x -> "mixed ${x}" }
}
