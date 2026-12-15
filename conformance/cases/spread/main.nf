workflow {
    def readings = [
        [tile: 'A01', zone: 'A', pollutants: [oil: 42]],
        [tile: 'A02', zone: 'A', pollutants: [plastics: 15]],
        [tile: 'B01', zone: 'B', pollutants: [solvents: 20]],
    ]
    println(readings*.tile)
    println(readings.tile)
    println(readings*.zone.unique())
    println(readings.findAll { r -> r.zone == 'A' }*.tile.join('+'))
    println(['a', 'b']*.toUpperCase())
    println(['abc', 'de']*.size())
    println([[1, 2], [3]]*.size())
    println(['a', null, 'c']*.toUpperCase())
    println(readings*.pollutants*.keySet())
    def m = [oil: 42, metals: 8]
    println(m*.key)
    println(m*.value)
    println(m.collect { k, _v -> k }*.toUpperCase())
    def empty = []
    println(empty*.tile)
    def n = null
    println(n*.tile)
}
