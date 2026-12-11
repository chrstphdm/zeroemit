// conformance: unordered
workflow {
    channel.of([zone: 'A', n: 1], 'x', file('map/a.txt'), 7, true, null, [['a'], [k: 'v']]).collect().view()
    channel.of('A01', 'A02').collect().map { bag -> "gstring ${bag} size ${bag.size()} first ${bag[0]} join ${bag.join(',')}" }.view()
    channel.of('A01', 'A02').collect().map { bag -> [bag, bag.collect { s -> s.toLowerCase() }] }.view()
    channel.of('C01', 'C02').collect().map { bag -> bag == ['C01', 'C02'] }.view()
}
