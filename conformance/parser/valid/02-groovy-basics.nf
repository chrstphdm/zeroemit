workflow {
    def threshold = 5
    def reading = [tile: 'A01', zone: 'A', pollutants: [oil: 42, metals: 8]]
    def ids = ['A01', 'A02', 'B01']
    def oil = reading.pollutants.oil
    def name = "Tile ${reading.tile} has ${oil} oil"
    def single = 'no ${interpolation} here'
    def multi = """
        tile: ${reading.tile}
        zone: ${reading['zone']}
        """
    println(name)
    println(single + multi)
    println(ids[0] + ids[-1])
    if( oil > threshold && !(reading.zone == 'B') ) {
        println('polluted')
    } else if( oil == threshold ) {
        println('borderline')
    } else {
        println('clean')
    }
    def label = oil > threshold ? 'dirty' : 'clean'
    def zone = reading.missing ?: 'unknown'
    def safe = reading?.tile
    def found = 'A01' in ids
    def n = '42' as Integer
    def total = 0
    total += 3
    total -= 1
    println("${label} ${zone} ${safe} ${found} ${n} ${total}")
}
