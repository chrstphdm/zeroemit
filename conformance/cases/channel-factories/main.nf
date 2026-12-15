// conformance: unordered
workflow {
    channel.value([1, 2]).view { x -> "value-list ${x}" }
    channel.value('x').map { x -> x * 2 }.view { x -> "value-map ${x}" }
    channel.value([a: 1]).view { x -> "value-map-literal ${x}" }
    channel.empty().view { x -> "never ${x}" }
    channel.empty().ifEmpty('was empty').view { x -> "empty ${x}" }
    channel.of().view { x -> "never ${x}" }
    channel.of(1, [2, 3], 'a').view { x -> "of ${x}" }
    channel.of([1, 2], [3, 4]).view { x -> "of-lists ${x}" }
    channel.fromList([]).view { x -> "never ${x}" }
    channel.fromList([1, [2, 3], 'a']).view { x -> "from-list ${x}" }
}
