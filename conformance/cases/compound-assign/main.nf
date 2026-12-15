def total(reading) {
    def sum = 0
    reading.pollutants.each { _name, amount -> sum += amount }
    return sum
}

workflow {
    def x = 10
    x -= 3
    x += 2
    def label = 'A'
    label += 1
    println(x)
    println(label)
    println(total([tile: 'A01', pollutants: [oil: 42, metals: 8]]))
    println(total([tile: 'A03', pollutants: [:]]))
}
