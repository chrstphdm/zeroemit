workflow {
    def p = [oil: 42, metals: 8]
    p.x = 1
    p['y'] = 2
    p.oil += 1
    p['metals'] *= 2
    println(p)
    def counts = [:]
    ['A', 'B', 'A', 'A'].each { z -> counts[z] = (counts[z] ?: 0) + 1 }
    println(counts)
    def nested = [a: [b: 1]]
    nested.a.b = 5
    nested.a.c = 6
    println(nested)
    def l = [1, 2, 3]
    l[1] = 9
    l[5] = 1
    println(l)
    l[-1] = 7
    println(l)
    l[0] += 10
    println(l)
    def total = [sum: 0]
    [1, 2, 3].each { n -> total.sum += n }
    println(total)
}
