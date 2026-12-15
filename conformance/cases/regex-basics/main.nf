// conformance: unordered
workflow {
    channel.of('A01', 'B02', 'A03').filter(~/A.*/).view { x -> "regex ${x}" }
    channel.of('A01', 'B02', 'A03').filter(~/A/).view { x -> "partial ${x}" }
    channel.of('A01', 'B02', 'A03').filter('A01').view { x -> "value ${x}" }
    channel.of(1, 2, 3).filter(2).view { x -> "number ${x}" }
    channel.of('A01', 'B02').filter { t -> t =~ /^A/ }.view { x -> "find ${x}" }

    println('A01' ==~ /A\d+/)
    println('A01' ==~ /A/)
    println('A01'.matches('A\\d+'))
    println('A01'.matches('A'))
    println(~/A.*/)

    def tile = 'B02'
    if (tile =~ /B/) println('in zone B')
    if (!(tile =~ /Z/)) println('not in zone Z')
    println(tile =~ /Z/ ? 'y' : 'n')

    def m = 'A01' =~ /([A-Z])(\d+)/
    println(m.find())
    println(m.groupCount())
    println(m[0])
    println(m[0][1])
    println(m[0][2])
    println(m.size())
    def pairs = 'a1b2' =~ /[a-z]\d/
    println(pairs[0])
    println(pairs[1])
    println(pairs.size())
    println('A01' =~ /A/)
}
