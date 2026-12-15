// conformance: unordered
workflow {
    def v = channel.value(5)
    v.filter { x -> x > 3 }.view { x -> "filter ${x}" }
    v.filter { x -> x > 9 }.view { x -> "filter-no ${x}" }
    v.flatMap { x -> [x, x + 1] }.view { x -> "flatMap ${x}" }
    v.map { x -> x * 2 }.map { y -> y + 1 }.view { x -> "map ${x}" }
    v.toList().view { x -> "toList ${x}" }
    v.collect().view { x -> "collect ${x}" }
    v.count().view { x -> "count ${x}" }
    v.first().view { x -> "first ${x}" }
    v.ifEmpty('z').view { x -> "ifEmpty ${x}" }
    v.unique().view { x -> "unique ${x}" }
    v.sum().view { x -> "sum ${x}" }
    v.last().view { x -> "last ${x}" }
    v.flatten().view { x -> "flatten ${x}" }
    v.toSortedList().view { x -> "toSortedList ${x}" }
    v.subscribe { x -> println("subscribe ${x}") }
    v.branch { x -> a: x > 1 }.a.view { x -> "branch ${x}" }
    channel.of(1, 2, 3).collect().map { l -> l.size() }.view { x -> "collect-size ${x}" }
    channel.of(1, 2, 3).collect().filter { l -> l.size() > 2 }.view { x -> "collect-filter ${x}" }
    channel.of([1, 2], [3]).collect().flatMap { l -> l }.view { x -> "collect-flatMap ${x}" }
}
