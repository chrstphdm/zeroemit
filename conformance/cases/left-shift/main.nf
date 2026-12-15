workflow {
    def threshold = 10
    def readings = [
        [tile: 'A01', pollutants: [oil: 42, metals: 8]],
        [tile: 'A02', pollutants: [plastics: 15]],
        [tile: 'A03', pollutants: [forever: 4]],
    ]
    def polluted = []
    readings.each { r ->
        if (r.pollutants.values().sum() > threshold) {
            polluted << r.tile
        }
    }
    println(polluted.join(', '))
    def typo = []
    readings.each { r -> typo << r.title }
    println(typo.join(', '))
    println(typo.size())
    def chained = []
    chained << 'a' << 'b'
    println(chained)
    def totals = [A01: 50]
    totals << [A02: 15]
    println(totals)
}
